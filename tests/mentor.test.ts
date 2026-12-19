import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mentorSource, openStore } from '../src/server/store'
import { makeApi } from '../src/server/session'
import { ask } from '../src/server/mentor'
import { listSources, prepareSource, runSource } from '../src/server/sources'
import type { Api, Snapshot } from '../src/shared/contracts'

vi.mock('../src/server/sources', async original => ({
  limits: (await original<typeof import('../src/server/sources')>()).limits,
  runSource: vi.fn(), listSources: vi.fn(), prepareSource: vi.fn(), reasonFor: () => 'Kaynak kullanılamıyor.',
}))

let db: ReturnType<typeof openStore>
let api: Api
let first: Snapshot
let id: string
const model = vi.mocked(runSource)
beforeEach(async () => {
  db = openStore(':memory:')
  api = makeApi(db)
  first = await api.create('PrivateName')
  id = first.profile.id
  model.mockResolvedValue('{"id":"base"}')
  vi.mocked(listSources).mockResolvedValue([{ id: 'codex', ready: true }, { id: 'claude', ready: false }])
})
afterEach(() => {
  db.close()
  vi.useRealTimers()
  vi.resetAllMocks()
})

it('classifies 225 without sending identities, operands or the key', async () => {
  const next = await api.submit(id, first.current.id, 'a', 225)
  const reply = await api.hint(id, next.current.id)
  expect(reply).toMatchObject({ source: 'model', text: 'İndirim hangi fiyat üzerinden yapıldı?' })
  const prompt = model.mock.calls[0][1]
  expect(prompt).toContain('added')
  expect(prompt).toMatch(/added = the student added the percent to the sale price instead of dividing/)
  expect(prompt).toMatch(/other = /)
  expect(prompt).toMatch(/none = /)
  expect(prompt).not.toMatch(/PrivateName|225|240|180|160/)
  expect(prompt).not.toContain(id)
})

it.each(['```json\n{"id":"base"}\n```', 'Seçim: {"id":"base"}.'])('accepts the first JSON object in %s', async output => {
  model.mockResolvedValue(output)
  expect(await api.hint(id, first.current.id)).toMatchObject({ source: 'model', text: 'İndirim hangi fiyat üzerinden yapıldı?' })
})

it.each(['Cevap 240', '{"id":"bad"}', '{"id":"base","answer":240}', 'null'])('blocks %s', async output => {
  model.mockResolvedValue(output)
  expect(await api.hint(id, first.current.id)).toMatchObject({ source: 'ready' })
})

it('aborts at five seconds even if the source never settles', async () => {
  vi.useFakeTimers()
  model.mockImplementation(() => new Promise(() => {}))
  const pending = api.hint(id, first.current.id)
  await vi.advanceTimersByTimeAsync(4999)
  expect(model.mock.calls[0][2].aborted).toBe(false)
  await vi.advanceTimersByTimeAsync(1)
  expect((await pending).source).toBe('ready')
  expect(model.mock.calls[0][2].aborted).toBe(true)
})

it('gives subscription sources twelve seconds', async () => {
  await api.useSource(id, 'codex')
  vi.useFakeTimers()
  model.mockImplementation(() => new Promise(() => {}))
  const pending = api.hint(id, first.current.id)
  await vi.advanceTimersByTimeAsync(11_999)
  expect(model.mock.calls[0][2].aborted).toBe(false)
  await vi.advanceTimersByTimeAsync(1)
  expect((await pending).source).toBe('ready')
  expect(model.mock.calls[0][2].aborted).toBe(true)
})

it('starts the limit only after the login check', async () => {
  await api.useSource(id, 'codex')
  vi.useFakeTimers()
  vi.mocked(prepareSource).mockImplementation(() => new Promise(resolve => setTimeout(resolve, 4000)))
  model.mockImplementation(() => new Promise(() => {}))
  const pending = api.hint(id, first.current.id)
  await vi.advanceTimersByTimeAsync(4000 + 11_999)
  expect(model.mock.calls[0][2].aborted).toBe(false)
  await vi.advanceTimersByTimeAsync(1)
  expect((await pending).source).toBe('ready')
})

it('falls back with the reason when the source is not ready', async () => {
  vi.mocked(prepareSource).mockRejectedValue(new Error('Giriş yapılmadı.'))
  expect(await api.hint(id, first.current.id)).toMatchObject({ source: 'ready', reason: 'Kaynak kullanılamıyor.' })
  expect(model).not.toHaveBeenCalled()
})

it('persists assistance before waiting and drops a late answer', async () => {
  let finish!: (value: string) => void
  model.mockReturnValue(new Promise(resolve => { finish = resolve }))
  const pending = api.hint(id, first.current.id)
  const next = await api.submit(id, first.current.id, 'a', 240)
  expect(next.history[0]).toMatchObject({ assisted: true, independent: false })
  finish('{"id":"base"}')
  await expect(pending).rejects.toMatchObject({ status: 409 })
})

it('persists the chosen source per profile and rejects unknown or unavailable sources', async () => {
  const other = await api.create('Other')
  await expect(api.useSource(id, 'claude')).rejects.toMatchObject({ status: 400 })
  await expect(api.useSource(id, 'shell' as 'api')).rejects.toMatchObject({ status: 400 })
  await api.useSource(id, 'codex')
  expect(mentorSource(db, id)).toBe('codex')
  expect(mentorSource(db, other.profile.id)).toBeNull()
  expect(db.prepare("SELECT name FROM sqlite_master WHERE name = 'mentor_sources'").get()).toBeUndefined()
  const reopened = makeApi(db)
  expect((await reopened.open(id)).sourceId).toBe('codex')
  expect((await reopened.open(other.profile.id)).sourceId).toBe('api')
  await reopened.hint(id, first.current.id)
  expect(model.mock.calls[0][0]).toBe('codex')
  expect(await reopened.sources()).toHaveLength(2)
})

it('keeps goal selection within supplied skills, without exposing profile text', async () => {
  model.mockResolvedValue('{"id":"circuit"}')
  expect(await api.suggest(['python', 'circuit'], id)).toEqual(['circuit'])
  expect(await api.suggest([], id)).toEqual(['discount'])
  expect(model.mock.calls[0][1]).not.toContain(id)
  await expect(api.suggest(['unsafe' as 'python'])).rejects.toMatchObject({ status: 400 })
})

it('returns a single allowed goal without asking the model', async () => {
  expect(await api.suggest(['python'], id)).toEqual(['python'])
  expect(await api.suggest(['discount', 'discount'], id)).toEqual(['discount'])
  expect(model).not.toHaveBeenCalled()
})

it('limits teacher explanations to observed events and omits sensitive data', async () => {
  expect(await api.explain(id, 'discount')).toBe('Henüz denenmedi.')
  await api.submit(id, first.current.id, 'a', 225)
  model.mockResolvedValue('{"id":"unknown"}')
  expect(await api.explain(id, 'discount')).toContain('yanlış')
  expect(model.mock.calls[0][1]).not.toMatch(/PrivateName|225|240|180/)
})

it('returns only an allowed id from ask', async () => {
  expect(await ask({ skill: 'discount', format: 'text', error: 'added' }, new AbortController().signal)).toBe('base')
})
