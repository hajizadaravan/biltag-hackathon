import type { Api, Question, Skill, Snapshot } from './contracts'

const opening = { percent: 25, sale: 180 }
const questions: Record<Skill, Question> = {
  discount: { id: 'first', skill: 'discount', stage: 'probe', format: 'text', input: opening },
  python: {
    id: 'code', skill: 'python', stage: 'probe', format: 'code',
    input: { cases: [opening, { percent: 40, sale: 180 }] },
  },
  circuit: {
    id: 'lab', skill: 'circuit', stage: 'probe', format: 'lab',
    input: { wiring: 'parallel', removed: 'A' },
  },
}

export const fixture: Snapshot = {
  profile: { id: 'sample', alias: 'Deniz', sample: true },
  current: questions.discount,
  history: [],
  progress: {
    discount: { state: 'new', next: 'probe', format: 'text' },
    python: { state: 'new', next: 'probe', format: 'code' },
    circuit: { state: 'new', next: 'probe', format: 'lab' },
  },
}

const sessions = new Map([[fixture.profile.id, structuredClone(fixture)]])
const savedQuestions = new WeakMap<Snapshot, Record<Skill, Question>>()

function session(id: string) {
  const snapshot = sessions.get(id)
  if (!snapshot) throw new Error('Profil bulunamadı')
  return snapshot
}

// Scripted R1 preview only. The session adapter replaces this before grading goes live.
export const fixtureApi: Api = {
  async profiles() {
    return Array.from(sessions.values(), ({ profile }) => ({ ...profile }))
  },
  async create(alias) {
    const profile = { id: crypto.randomUUID(), alias, sample: false }
    sessions.set(profile.id, structuredClone({ ...fixture, profile }))
    return structuredClone(session(profile.id))
  },
  async open(id) {
    return structuredClone(session(id))
  },
  async select(id, skill) {
    const snapshot = session(id)
    const saved = savedQuestions.get(snapshot) ?? { ...questions }
    saved[snapshot.current.skill] = snapshot.current
    savedQuestions.set(snapshot, saved)
    snapshot.current = saved[skill]
    return structuredClone(snapshot)
  },
  async submit(id, questionId) {
    const snapshot = session(id)
    if (questionId === 'first' && snapshot.current.id === questionId) {
      snapshot.history.push({
        question: snapshot.current, correct: false, assisted: false, independent: true,
      })
      snapshot.current = {
        id: 'second', skill: 'discount', stage: 'probe', format: 'plain',
        input: { percent: 20, sale: 160 },
      }
      snapshot.progress.discount = { state: 'retry', next: 'probe', format: 'plain' }
    }
    return structuredClone(snapshot)
  },
  async hint(_id, questionId) {
    return { questionId, source: 'ready', text: 'İndirim hangi fiyat üzerinden yapıldı?' }
  },
  async sources() { return [] },
  async useSource(id, source) {
    session(id).sourceId = source
    return source
  },
  async suggest(tags) {
    return [...tags]
  },
  async classroom() {
    return Array.from(sessions.values(), ({ profile, history, progress }) =>
      structuredClone({ profile, history, progress }))
  },
  async explain(id) {
    return session(id).history.length ? 'Sade anlatımla tekrar deneyebilir.' : 'Henüz denenmedi.'
  },
}
