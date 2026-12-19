import type { Attempt, Input, Pair, Progress, Question, Skill } from '../shared/contracts'
import { original } from './discount'
import { inputKey, progress } from './progress'

function* candidates(skill: Skill, { next, format }: Progress, history: Attempt[]): Generator<Input> {
  if (skill === 'circuit') {
    const last = history.findLast(a => a.question.skill === 'circuit')?.question.input
    const removed = last && 'removed' in last && last.removed === 'A' ? 'B' : 'A'
    yield { wiring: 'parallel', removed }
    yield { wiring: 'series', removed }
    return
  }

  const opening = { percent: 25, sale: 180 }
  const plain = { percent: 20, sale: 160 }
  const visual = { percent: 50, sale: 60 }
  const custom = { percent: 40, sale: 180 }
  if (skill === 'python') {
    yield { cases: [opening, custom] }
    yield { cases: [visual, plain] }
    return
  }

  if (next === 'practice') yield opening
  else if (next === 'check') yield { percent: 10, sale: 180 }
  else yield format === 'plain' ? plain : format === 'visual' ? visual : opening

  yield custom
  for (let sale = 1; sale <= 10000; sale++) {
    for (let percent = 1; percent <= 90; percent++) {
      if (sale * 100 % (100 - percent) === 0) yield { percent, sale }
    }
  }
}

export function issue(skill: Skill, history: Attempt[], pair?: Pair, issued: Question[] = []): Question {
  const plan = progress(skill, history, issued)
  const used = new Set<string>()
  for (const question of [...issued, ...history.map(attempt => attempt.question)]) {
    if (question.skill === skill) used.add(inputKey(question.input))
  }

  const id = crypto.randomUUID()
  function question(input: Input): Question {
    const stage = used.has(inputKey(input)) ? 'practice' : plan.next
    const format = skill === 'discount' && stage === 'practice' ? 'visual' : plan.format
    return { id, skill, stage, format, input }
  }

  if (pair !== undefined) {
    if (skill !== 'discount' || plan.next !== 'check') {
      throw new RangeError('Fiyat yalnızca yeni indirim kontrolünde değiştirilebilir.')
    }
    original(pair)
    return question({ percent: pair.percent, sale: pair.sale })
  }

  let fallback: Input | undefined
  for (const input of candidates(skill, plan, history)) {
    fallback ??= input
    if (plan.next === 'practice' || !used.has(inputKey(input))) return question(input)
  }
  return question(fallback!)
}
