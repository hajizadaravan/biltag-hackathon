import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { POST } from '../src/app/api/study/route'
import { makeApi } from '../src/server/session'
import { openStore } from '../src/server/store'
import { makeStudy } from '../src/server/study'
import type { Study } from '../src/shared/study'

const model = vi.hoisted(() => ({ generateTopics: vi.fn(), generateLesson: vi.fn(), respond: vi.fn() }))
vi.mock('../src/server/studyModel', () => model)

const lesson = { explanation: 'İlk adım', example: 'Örnek', task: 'Uygula', source: 'codex' }
let dir: string
let db: ReturnType<typeof openStore>
let request: ReturnType<typeof makeStudy>
let profile: string
let other: string

beforeEach(async () => {
  vi.resetAllMocks()
  model.generateTopics.mockImplementation(async () => [
    { title: 'Başlangıç', parent: null, lesson, turns: [] },
    { title: 'Pratik', parent: 0, turns: [] },
  ])
  model.generateLesson.mockResolvedValue(lesson)
  model.respond.mockImplementation(async (_, kind, text, source) => ({
    kind, text, source, accepted: false, reply: 'Tekrar dene',
  }))
  dir = mkdtempSync(join(tmpdir(), 'esit-study-'))
  db = openStore(join(dir, 'demo.db'))
  const api = makeApi(db)
  profile = (await api.create('Deniz')).profile.id
  other = (await api.create('Ece')).profile.id
  request = makeStudy(db)
})

afterEach(() => {
  db.close()
  rmSync(dir, { recursive: true, force: true })
})

function create(goal = 'Blender') {
  return request({ action: 'create', profile, goal, source: 'codex' }) as Promise<Study>
}
function change({ id, version }: Study) {
  return { profile, id, version, source: 'api' }
}

it('resumes goal-specific work and keeps the original exercise and other profiles untouched', async () => {
  const old = await makeApi(db).open(profile)
  const one = await create()
  expect(one.current).toBe(0)
  expect(model.generateLesson).not.toHaveBeenCalled()
  const two = await create('İspanyolca')
  expect(await request({ action: 'list', profile })).toEqual([two, one])
  const result = await request({ ...change(one), action: 'submit', text: 'Küpü taşıdım' }) as Study
  expect(result.topics[0].turns[0]).toMatchObject({ source: 'api', text: 'Küpü taşıdım' })
  db.close()
  db = openStore(join(dir, 'demo.db'))
  request = makeStudy(db)
  expect(await request({ action: 'list', profile })).toEqual([result, two])
  expect(await request({ action: 'list', profile: other })).toEqual([])
  await expect(request({ ...change(result), profile: other, action: 'select', index: 1 }))
    .rejects.toMatchObject({ status: 404 })
  expect(await makeApi(db).open(profile)).toEqual(old)
})

it('rejects late replies and reuses lessons without network calls', async () => {
  const study = await create()
  let finish!: (value: unknown) => void
  model.respond.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  const late = request({ ...change(study), action: 'ask', text: 'Neden?' })
  const next = await request({ ...change(study), action: 'select', index: 1 }) as Study
  finish({ kind: 'ask', text: 'Neden?', source: 'api', accepted: false, reply: 'Geç yanıt' })
  await expect(late).rejects.toMatchObject({ status: 409 })
  await expect(request({ ...change(study), action: 'ask', text: 'Neden?' }))
    .rejects.toMatchObject({ status: 409 })
  expect(model.respond).toHaveBeenCalledTimes(1)
  const back = await request({ ...change(next), action: 'select', index: 0 }) as Study
  expect(back.topics[0].turns).toEqual([])
  expect(model.generateLesson).toHaveBeenCalledTimes(1)
})

it('rejects invalid inputs before generation and preserves state after provider failure', async () => {
  const study = await create()
  for (const invalid of [
    { action: 'create', goal: ' ', source: 'codex' },
    { action: 'ask', text: 'hi', source: 'unknown' },
    { action: 'submit', text: '' },
    { action: 'select', index: 2 },
    { action: 'select', index: 0.5 },
    { action: 'select', index: 1, version: null },
    { action: 'delete' },
  ]) await expect(request({ ...change(study), ...invalid })).rejects.toMatchObject({ status: 400 })
  expect(model.generateTopics).toHaveBeenCalledTimes(1)
  expect(model.generateLesson).not.toHaveBeenCalled()
  expect(model.respond).not.toHaveBeenCalled()
  model.respond.mockRejectedValueOnce(new Error('private token'))
  await expect(request({ ...change(study), action: 'ask', text: 'Neden?' }))
    .rejects.toMatchObject({ status: 502, message: 'Model yanıt vermedi.' })
  expect(await request({ action: 'list', profile })).toEqual([study])
})

it('refuses cross-origin requests and non-JSON content', async () => {
  const send = (origin: string, type: string) => POST(new Request('http://localhost/api/study', {
    method: 'POST', headers: { origin, 'content-type': type }, body: '{}',
  }))
  expect((await send('https://bad.example', 'application/json')).status).toBe(403)
  expect((await send('http://localhost', 'text/plain')).status).toBe(415)
})
