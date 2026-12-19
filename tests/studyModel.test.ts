import { beforeEach, expect, it, vi } from 'vitest'
import type { Study } from '../src/shared/study'
import { generateTopics, generateLesson, respond } from '../src/server/studyModel'
import { runSource } from '../src/server/sources'

vi.mock('../src/server/sources', () => ({ runSource: vi.fn() }))
const run = vi.mocked(runSource)
beforeEach(() => { run.mockReset() })

const lesson = { explanation: 'Taşıma', example: 'G X 2', task: 'Küpü 3 birim kaydır. Tuşları yaz.' }
const topics = Array.from({ length: 8 }, (_, i) => ({
  title: 'Konu ' + i,
  parent: i ? Math.floor((i - 1) / 2) : null,
}))
const study: Study = {
  id: 'private-study-id', goal: 'Blender', current: 0, version: 3, source: 'api',
  topics: topics.map((topic, i) => i ? { ...topic, turns: [] } : {
    ...topic, lesson: { ...lesson, source: 'api' },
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
    { topics, lesson: { ...lesson, source: 'api' } },
  ]) {
    run.mockResolvedValueOnce(JSON.stringify(data))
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

it('retains coaching context and limits positive assessment to submitted text', async () => {
  run.mockResolvedValue(JSON.stringify({reply: 'Yazdığın sıra uygun.', accepted: true}))
  const text = 'G X 3'
  const turn = await respond(study, 'submit', text, 'codex')
  expect(turn).toEqual({kind: 'submit', text, source: 'codex', accepted: true, reply: 'Yazdığın sıra uygun.'})
  for (const part of [lesson.task, text, 'G Y','Ekseni tekrar seç.']) expect(run.mock.calls[0][1]).toContain(part)
  expect((await respond(study, 'ask', 'Neden?', 'api')).accepted).toBe(false)
})

it('never passes model garbage through an error or accepts a truthy string', async () => {
  for (const raw of ['sensitive garbage', '{"accepted":"false","reply":"sensitive"}', '{"accepted":true,"reply":""}']) {
    run.mockResolvedValueOnce(raw)
    await expect(respond(study, 'submit', 'test', 'api')).rejects.toThrow(/^Geçersiz model yanıtı\.$/)
  }
})
