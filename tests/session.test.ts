import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { original } from '../src/domain/discount'
import { makeApi } from '../src/server/session'
import { openStore } from '../src/server/store'
import type { Api, Pair, Snapshot } from '../src/shared/contracts'

let dir: string
let db: ReturnType<typeof openStore>
let api: Api
let first: Snapshot
let id: string

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'esit-session-'))
  db = openStore(join(dir, 'demo.db'))
  api = makeApi(db)
  first = await api.create('  Deniz ')
  id = first.profile.id
})

afterEach(() => {
  db.close()
  rmSync(dir, { recursive: true, force: true })
})

function send(snapshot: Snapshot, answer: number, key: string = crypto.randomUUID()) {
  return api.submit(id, snapshot.current.id, key, answer)
}

it('replays the saved result even after another answer, rejecting conflicting retries', async () => {
  const second = await send(first, 225, 'one')
  expect(second.current.format).toBe('plain')
  const third = await send(second, 200)
  expect(third.progress.discount.state).toBe('mixed')
  expect(third.current.format).toBe('visual')
  expect(await send(first, 225, 'one')).toEqual(second)
  await expect(send(first, 240, 'one')).rejects.toMatchObject({ status: 409 })
  await expect(send(third, 225, 'one')).rejects.toMatchObject({ status: 409 })
  await expect(send(first, 225)).rejects.toMatchObject({ status: 409 })
  expect(await api.open(id)).toEqual(third)
})

it('grades independent checks after visual practice and explains progress', async () => {
  const visual = await send(await send(first, 225), 200)
  const practice = await send(visual, 120)
  expect(practice.current.stage).toBe('practice')
  const check = await send(practice, 240)
  expect(check.history.at(-1)?.independent).toBe(false)
  expect(check.current.stage).toBe('check')
  const custom = await api.select(id, 'discount', { percent: 40, sale: 180 })
  const result = await send(custom, 300)
  expect(result.progress.discount.state).toBe('mastered')
  expect(await api.explain(id, 'discount')).toBeTruthy()
})

it('remembers skipped questions and forbids changing practice into a check', async () => {
  const check = await send(first, 240)
  const fresh = await api.select(id, 'discount')
  expect(fresh.current.input).not.toEqual(check.current.input)
  const pair = { percent: 10, sale: 180 }
  const repeated = await api.select(id, 'discount', pair)
  expect(repeated.current.stage).toBe('practice')
  await expect(api.select(id, 'discount', pair)).rejects.toMatchObject({ status: 400 })
  expect((await send(repeated, 200)).progress.discount.state).toBe('retry')
})

it('persists help and the current question through restart', async () => {
  const check = await send(first, 240)
  await expect(api.hint(id, first.current.id)).rejects.toMatchObject({ status: 409 })
  expect(await api.hint(id, check.current.id)).toMatchObject({ source: 'ready', questionId: check.current.id })
  db.close()
  db = openStore(join(dir, 'demo.db'))
  api = makeApi(db)
  expect(await api.open(id)).toEqual(check)
  const result = await send(check, 200)
  expect(result.history.at(-1)).toMatchObject({ assisted: true, independent: false, correct: true })
  expect(result.progress.discount.state).toBe('retry')
})

it('isolates questions, retry keys and classroom histories by profile', async () => {
  const other = await api.create('Ece')
  await expect(send(other, 240)).rejects.toMatchObject({ status: 409 })
  await expect(api.hint(id, other.current.id)).rejects.toMatchObject({ status: 409 })
  await expect(api.open('absent')).rejects.toMatchObject({ status: 404 })
  const one = await send(first, 225, 'shared')
  const two = await api.submit(other.profile.id, other.current.id, 'shared', 240)
  expect(await api.profiles()).toEqual([{ id, alias: 'Deniz', sample: false }, other.profile])
  expect(await api.classroom()).toEqual([one, two].map(({ profile, history, progress, availableSkills }) =>
    ({ profile, history, progress, availableSkills })))
})

it('rejects invalid arguments before they affect the session', async () => {
  await expect(api.create('  ')).rejects.toMatchObject({ status: 400 })
  await expect(api.select(id, 'python')).rejects.toMatchObject({ status: 400 })
  await expect(api.select(id, 'discount', { percent: 40, sale: 180 })).rejects.toMatchObject({ status: 400 })
  await expect(api.submit(id, first.current.id, 'a', true)).rejects.toMatchObject({ status: 400 })
  await expect(send(first, Infinity)).rejects.toMatchObject({ status: 400 })
  await expect(send(first, 240, ' ')).rejects.toMatchObject({ status: 400 })
  expect(await api.open(id)).toEqual(first)
  expect(await api.suggest(['python', 'discount'])).toEqual(['discount'])
  const check = await send(first, 240)
  await expect(api.select(id, 'discount', { percent: 40, sale: 181 })).rejects.toMatchObject({ status: 400 })
  expect(await api.open(id)).toEqual(check)
})

it('rolls back the next question when saving the attempt fails', async () => {
  db.exec("CREATE TRIGGER fail BEFORE INSERT ON attempts BEGIN SELECT RAISE(ABORT, 'full'); END")
  await expect(send(first, 225)).rejects.toThrow('full')
  expect(await api.open(id)).toEqual(first)
  expect(db.prepare('SELECT id FROM questions').all()).toHaveLength(1)
})

it('requires short aliases and positive safe whole prices', async () => {
  await expect(api.create('a'.repeat(33))).rejects.toMatchObject({ status: 400 })
  for (const answer of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    await expect(send(first, answer)).rejects.toMatchObject({ status: 400 })
  }
  expect(await api.open(id)).toEqual(first)
})

it('offers only ready lessons', () => expect(first.availableSkills).toEqual(['discount']))

it('keeps help on a check that is skipped and issued again', async () => {
  const check = await send(first, 240)
  expect(check.current.stage).toBe('check')
  await api.hint(id, check.current.id)
  const again = await api.select(id, 'discount')
  const result = await send(again, original(again.current.input as Pair))
  expect(result.history.at(-1)).toMatchObject({ correct: true, assisted: true, independent: false })
  expect(result.progress.discount.state).not.toBe('mastered')
})

it('keeps help on a plain question that is skipped and issued again', async () => {
  const plain = await send(first, 225)
  await api.hint(id, plain.current.id)
  const again = await api.select(id, 'discount')
  const result = await send(again, original(again.current.input as Pair))
  expect(result.history.at(-1)).toMatchObject({ assisted: true, independent: false })
})
