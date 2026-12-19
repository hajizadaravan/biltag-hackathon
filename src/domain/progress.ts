import type { Attempt, Format, Input, Pair, Progress, Question, Skill, State } from '../shared/contracts'

const firstFormat: Record<Skill, Format> = { discount: 'text', python: 'code', circuit: 'lab' }

function pairKey({ percent, sale }: Pair): string {
  return `${percent}/${sale}`
}

export function inputKey(input: Input): string {
  if ('cases' in input) return input.cases.map(pairKey).sort().join(',')
  if ('wiring' in input) return `${input.wiring}/${input.removed}`
  return pairKey(input)
}

// Issued questions are chronological and may include skipped questions and the current one.
export function progress(skill: Skill, history: Attempt[], issued: Question[] = []): Progress {
  const first = new Map<string, string>()
  for (const question of issued) {
    if (question.skill !== skill) continue
    const key = inputKey(question.input)
    if (!first.has(key)) first.set(key, question.id)
  }

  const attempts = history.filter(attempt => attempt.question.skill === skill)
  const latest = attempts.at(-1)
  const format = firstFormat[skill]
  if (!latest) return { state: 'new', next: 'probe', format }

  const seen = new Set<string>()
  const probes: Attempt[] = []
  let previousLamp: 'A' | 'B' | undefined
  let hasProbe = false
  let lastCheck: Attempt | undefined
  for (const attempt of attempts) {
    const { question, assisted, independent } = attempt
    if (question.stage === 'probe') hasProbe = true
    const key = inputKey(question.input)
    const fresh = !seen.has(key) && (!first.has(key) || first.get(key) === question.id)
    seen.add(key)
    if ('removed' in question.input) {
      const repeatedLamp = previousLamp === question.input.removed
      previousLamp = question.input.removed
      if (question.stage === 'check' && repeatedLamp) continue
    }
    if (!fresh || assisted || !independent) continue
    if (question.stage === 'probe') probes.push(attempt)
    if (question.stage === 'check' && hasProbe) lastCheck = attempt
  }

  // The map reflects independent evidence. The next activity also depends on practice.
  const state = evidenceState(probes, lastCheck)
  const check: Progress = { state, next: 'check', format }
  const practice: Progress = { state, next: 'practice', format: skill === 'discount' ? 'visual' : format }
  if (lastCheck) return lastCheck === latest && !latest.correct ? practice : check
  if (latest.question.stage !== 'probe') return check
  if (latest.question.format === 'visual' || state === 'practice') return practice
  if (probes.at(-1) !== latest) return { state, next: 'probe', format: latest.question.format }
  if (state === 'mixed') return { state, next: 'probe', format: 'visual' }
  if (!latest.correct && skill === 'discount') return { state, next: 'probe', format: 'plain' }
  return check
}

function evidenceState(probes: Attempt[], lastCheck?: Attempt): State {
  if (lastCheck) return lastCheck.correct ? 'mastered' : 'retry'
  const correct = probes.filter(probe => probe.correct)
  const wrong = probes.filter(probe => !probe.correct)
  if (correct.length === 0 && wrong.length >= 2) return 'practice'
  if (correct.some(a => wrong.some(b => a.question.format !== b.question.format))) return 'mixed'
  return 'retry'
}
