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
  model.respond.mockImplementation(async (_, text, source) => ({
    kind: 'submit', text, source, accepted: false, reply: 'Tekrar dene',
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
  const late = request({ ...change(study), action: 'submit', text: 'G Y' })
  const next = await request({ ...change(study), action: 'select', index: 1 }) as Study
  finish({ kind: 'submit', text: 'G Y', source: 'api', accepted: false, reply: 'Geç yanıt' })
  await expect(late).rejects.toMatchObject({ status: 409 })
  await expect(request({ ...change(study), action: 'submit', text: 'G Y' }))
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
    { action: 'ask', text: 'hi' },
    { action: 'submit', text: 'hi', source: 'unknown' },
    { action: 'submit', text: '' },
    ...[-1, 101, 42.5, '50', null].map(confidence => ({ action: 'submit', text: '4', confidence })),
    ...['x'.repeat(1001), 1, null, 'a\0'].map(note => ({ action: 'submit', text: '4', note })),
    { action: 'select', index: 2 },
    { action: 'select', index: 0.5 },
    { action: 'select', index: 1, version: null },
    { action: 'delete' },
  ]) await expect(request({ ...change(study), ...invalid })).rejects.toMatchObject({ status: 400 })
  expect(model.generateTopics).toHaveBeenCalledTimes(1)
  expect(model.generateLesson).not.toHaveBeenCalled()
  expect(model.respond).not.toHaveBeenCalled()
  model.respond.mockRejectedValueOnce(new Error('private token'))
  await expect(request({ ...change(study), action: 'submit', text: 'G Y' }))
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

it('grades the original question offline, withholding the answer key on every response', async () => {
  const exercise = {
    ...lesson, task: '2 + 2?', choices: ['3', '4', '5', '6'],
    grading: {
      answerIndex: 1, success: 'İki çift dört eder.',
      explanation: 'İlk sayının üstüne ekle.', example: '3 + 2 için 3, 4, 5 diye say.',
    },
  }
  model.generateTopics.mockResolvedValueOnce([{title: 'Toplama', parent: null, lesson: exercise, turns: []}])
  const study = await create('Matematik')
  expect(study.topics[0].lesson?.choices).toEqual(exercise.choices)
  expect(study.topics[0].lesson).not.toHaveProperty('grading')
  expect(JSON.stringify(study)).not.toContain(exercise.grading.success)
  await expect(request({...change(study), action: 'submit', text: 'none'})).rejects.toMatchObject({status: 400})
  let current = study
  for (const text of ['Bilmiyorum', '3', '4']) {
    const result = await request({...change(current), action: 'submit', text}) as Study
    const topic = result.topics[0]
    expect(topic.lesson).toEqual(study.topics[0].lesson)
    expect(topic.turns.at(-1)).toMatchObject(text === '4'
      ? {accepted: true, reply: exercise.grading.success}
      : {accepted: false, reply: exercise.grading.explanation, example: exercise.grading.example})
    expect(await request({ action: 'list', profile })).toEqual([result])
    current = result
  }
  expect(model.respond).not.toHaveBeenCalled()
  expect(current.topics[0].turns).toHaveLength(3)
})

it('opens a full starter path without a provider and rejects generation through the starter source', async () => {
  const study = await request({ action: 'starter', profile }) as Study
  expect(study.source).toBe('starter')
  expect(study.topics.length).toBeGreaterThan(1)
  for (const topic of study.topics) {
    expect(topic.lesson?.choices).toHaveLength(4)
    expect(topic.lesson).not.toHaveProperty('grading')
  }
  const selected = await request({...change(study), action: 'select', source: 'starter', index: 1}) as Study
  expect(selected.current).toBe(1)
  const attempt = await request({...change(selected), action: 'submit', source: 'starter', text: 'Bilmiyorum'}) as Study
  expect(attempt.topics[1].turns[0].example).toBeTruthy()
  await expect(request({ action: 'create', profile, source: 'starter', goal: 'İngilizce' }))
    .rejects.toMatchObject({status: 400})
  expect(model.generateTopics).not.toHaveBeenCalled()
  expect(model.generateLesson).not.toHaveBeenCalled()
  expect(model.respond).not.toHaveBeenCalled()
})

it('stores confidence and notes privately for both legacy and multiple-choice submissions', async () => {
  const study = await create()
  const privateFields = { confidence: 0, note: 'X eksenini karıştırıyorum.' }
  const after = await request({
    ...change(study), action: 'submit', text: 'G Y', ...privateFields,
  }) as Study
  expect(after.topics[0].turns[0]).toMatchObject(privateFields)
  const next = await request({
    ...change(after), action: 'submit', text: 'G X 3', confidence: 100,
  }) as Study
  await request({ ...change(next), action: 'select', index: 1 })
  expect(JSON.stringify(model.respond.mock.calls)).not.toContain(privateFields.note)
  expect(JSON.stringify(model.generateLesson.mock.calls)).not.toContain('confidence')
  const starter = await request({ action: 'starter', profile }) as Study
  const result = await request({
    ...change(starter), action: 'submit', text: 'Bilmiyorum', ...privateFields,
  }) as Study
  expect(result.topics[0].turns[0]).toMatchObject(privateFields)
  expect(await request({ action: 'list', profile })).toContainEqual(result)
})
