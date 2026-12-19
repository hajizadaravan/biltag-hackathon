import { beforeEach, expect, it, vi } from 'vitest'
import type { Study } from '../src/shared/study'
import { generateTopics, generateLesson, respond } from '../src/server/studyModel'
import { runSource } from '../src/server/sources'

vi.mock('../src/server/sources', () => ({ runSource: vi.fn() }))
const run = vi.mocked(runSource)
beforeEach(() => { run.mockReset() })

const legacyLesson = { explanation: 'Taşıma', example: 'G X 2', task: 'Küpü 3 birim kaydır. Tuşları yaz.' }
const lesson = {
  explanation: 'Önce G ile taşımayı başlat.', example: 'G X 2',
  task: 'Küpü X ekseninde 3 birim nasıl kaydırırsın?',
  choices: ['G X 4', 'G X 3', 'G Z 3', 'G Y 3'],
  grading: {
    answerIndex: 1, success: 'G ile taşıdın, X ile ekseni seçtin.',
    explanation: 'G ile başlayıp ekseni ve mesafeyi sırayla yaz.',
    example: 'Y ekseninde beş birim için G Y 5 kullan.',
  },
}
const topics = Array.from({ length: 8 }, (_, i) => ({
  title: 'Konu ' + i,
  parent: i ? Math.floor((i - 1) / 2) : null,
}))
const study: Study = {
  id: 'private-study-id', goal: 'Blender', current: 0, version: 3, source: 'api',
  topics: topics.map((topic, i) => i ? { ...topic, turns: [] } : {
    ...topic, lesson: { ...legacyLesson, source: 'api' },
    turns: [{ kind: 'submit', text: 'G Y', reply: 'Ekseni tekrar seç.', source: 'api', accepted: false }],
  }),
}

it('gets a branching plan and the first practical lesson in one extended request', async () => {
  run.mockResolvedValueOnce(JSON.stringify({ topics, lesson }))
  const plan = await generateTopics('Blender', 'codex')
  expect(run).toHaveBeenCalledExactlyOnceWith('codex', expect.stringContaining('Blender'), expect.any(AbortSignal), 75000, expect.objectContaining({type: 'object'}))
  expect(plan[0]).toEqual({ ...topics[0], lesson: { ...lesson, source: 'codex' }, turns: [] })
  expect(plan[1]).toEqual({ ...topics[1], turns: [] })
})

it('rejects bad topology, names, count, invalid lesson fields and invented progress', async () => {
  for (const data of [
    { topics: topics.slice(0, 7), lesson },
    { topics: topics.map((t,i) => ({ ...t, parent: i ? i-1 : null })), lesson },
    ...[{parent: 7}, {parent: 1}, {parent: null}, {parent: 0.5}, {title: ' Konu 0 '}, {turns: []}]
      .map(change => ({ topics: topics.map((t,i) => i === 1 ? {...t, ...change} : t), lesson })),
    { topics, lesson: { ...lesson, example: '   ' } },
    { topics, lesson: { ...legacyLesson, source: 'api' } },
  ]) {
    run.mockResolvedValue(JSON.stringify(data))
    await expect(generateTopics('İspanyolca', 'api')).rejects.toThrow()
  }
})

it('grounds a new lesson in the goal, selected node and previous effort across providers', async () => {
  run.mockResolvedValueOnce(JSON.stringify(lesson))
  expect(await generateLesson(study, 2, 'claude')).toEqual({ ...lesson, source: 'claude' })
  const [source, prompt] = run.mock.calls[0]
  expect(source).toBe('claude')
  for (const part of ['Blender','Konu 2','G Y','Ekseni tekrar seç.']) expect(prompt).toContain(part)
  expect(prompt).not.toContain(study.id)
})

it('evaluates previous text exercises with the same history', async () => {
  run.mockResolvedValue(JSON.stringify({reply: 'Yazdığın sıra uygun.', accepted: true, example: ''}))
  const text = 'G X 3'
  const turn = await respond(study, text, 'codex')
  expect(turn).toEqual({kind: 'submit', text, source: 'codex', accepted: true, reply: 'Yazdığın sıra uygun.'})
  for (const part of [legacyLesson.task, text, 'G Y','Ekseni tekrar seç.']) expect(run.mock.calls[0][1]).toContain(part)
  run.mockResolvedValue(JSON.stringify({reply: 'Ekseni seç.', accepted: false, example: 'G Z 6'}))
  expect(await respond(study, 'G', 'codex')).toMatchObject({accepted: false, example: 'G Z 6'})
})

it('never passes model garbage through an error or accepts a truthy string', async () => {
  for (const raw of ['sensitive garbage', '{"accepted":"false","reply":"sensitive","example":"test"}', '{"accepted":true,"reply":"","example":""}']) {
    run.mockResolvedValue(raw)
    await expect(respond(study, 'test', 'api')).rejects.toThrow(/^Geçersiz model yanıtı\.$/)
  }
})

it('retries malformed JSON or a structurally invalid exercise just once', async () => {
  for (const invalid of [
    'bad JSON',
    JSON.stringify({ ...lesson, choices: lesson.choices.slice(1) }),
    JSON.stringify({ ...lesson, choices: ['G', 'G ', 'Y', 'Z'] }),
    JSON.stringify({ ...lesson, choices: ['G', 'Bilmiyorum', 'Y', 'Z'] }),
    JSON.stringify({ ...lesson, grading: { ...lesson.grading, answerIndex: 4 } }),
    JSON.stringify({ ...lesson, grading: { ...lesson.grading, example: lesson.example } }),
  ]) {
    run.mockReset()
    run.mockResolvedValueOnce(invalid).mockResolvedValueOnce(JSON.stringify(lesson))
    expect(await generateLesson(study, 2, 'api')).toMatchObject(lesson)
    expect(run).toHaveBeenCalledTimes(2)
    expect(run.mock.calls[1][1]).toContain('Konu 2')
    expect(run.mock.calls[1][4]).toEqual(run.mock.calls[0][4])
  }
  run.mockReset()
  run.mockResolvedValue('{}')
  await expect(generateLesson(study, 2, 'api')).rejects.toThrow('Geçersiz model yanıtı.')
  expect(run).toHaveBeenCalledTimes(2)
})

it('does not spend a retry on a provider outage', async () => {
  run.mockRejectedValue(new Error('unavailable'))
  await expect(generateLesson(study, 2, 'api')).rejects.toThrow('unavailable')
  expect(run).toHaveBeenCalledTimes(1)
})

it.each(['api', 'codex', 'claude', 'free'] as const)('applies the same practice contract to %s', async source => {
  run.mockResolvedValue('```json\n' + JSON.stringify(lesson) + '\n```')
  expect(await generateLesson(study, 2, source)).toEqual({ ...lesson, source })
  const schema = run.mock.calls[0][4]
  expect(schema).toMatchObject({
    additionalProperties: false,
    properties: {
      choices: { minItems: 4, maxItems: 4 },
      grading: { properties: { answerIndex: { minimum: 0, maximum: 3 } } },
    },
  })
})
