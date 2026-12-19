import { expect, it } from 'vitest'
import { fixture } from '../src/shared/fixture'
import { classifyDiscount, explainSkill, explainStep, readyHint } from '../src/server/evidence'
import type { Attempt, Snapshot } from '../src/shared/contracts'

const pair = { percent: 25, sale: 180 }
const miss: Attempt = { question: fixture.current, correct: false, assisted: false, independent: true }
const retry: Snapshot = {
  ...fixture, history: [miss],
  current: { ...fixture.current, id: 'plain', format: 'plain', input: { percent: 20, sale: 160 } },
}

it.each([[225,'added'], [135,'discounted'], [45,'portion'], [240,'none'], [230,'other']] as const)(
  'classifies a possible calculation for %i', (value, kind) => {
    expect(classifyDiscount(pair, value)).toBe(kind)
  },
)

it('uses the previous numbers, avoids ambiguous guesses and keeps answers private', () => {
  expect(classifyDiscount({ percent: 40, sale: 180 }, 252)).toBe('added')
  expect(classifyDiscount({ percent: 50, sale: 60 }, 30)).toBe('other')
  const hints = [225,135,45].map(value => readyHint(retry, value))
  expect(new Set(hints).size).toBe(3)
  expect(hints.join(' ')).not.toMatch(/240|200|Deniz/)
  expect(explainStep(retry)).toContain('sade')
})

it('separates independent evidence, help, practice and other skills', () => {
  const history = [miss, { ...miss, question: retry.current, correct: true },
    { ...miss, assisted: true, independent: false },
    { ...miss, independent: false, question: { ...miss.question, stage: 'practice' as const } },
    { ...miss, question: { ...miss.question, skill: 'python' as const } }]
  const text = explainSkill({ ...retry, history }, 'discount')
  expect(text).toContain('Metin 0/1')
  expect(text).toContain('Sade 1/1')
  expect(text).toContain('İpuçlu 1')
  expect(text).toContain('Alıştırma 1')
  expect(text).not.toContain('Deniz')
})

it('suggests a reverse-order comparison for mixed evidence without claiming a diagnosis', () => {
  const mixed: Snapshot = {
    ...retry, history: [miss, { ...miss, question: retry.current, correct: true }],
    progress: { ...retry.progress, discount: { state: 'mixed', next: 'probe', format: 'visual' } },
  }
  const text = explainSkill(mixed, 'discount')
  expect(text).toContain('Önce sade')
  expect(text).toContain('144 TL')
  expect(text).toContain('176 TL')
  expect(text).not.toContain('180 TL')
})
