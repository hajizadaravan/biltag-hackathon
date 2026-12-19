import type { DatabaseSync } from 'node:sqlite'
import { original } from '../domain/discount'
import { progress } from '../domain/progress'
import { issue } from '../domain/questions'
import { hintFor, suggestFor, explainFor } from './mentor'
import { listSources } from './sources'
import type { SourceId, MentorInput, Api, Attempt, Pair, Profile, Question, Skill, Snapshot } from '../shared/contracts'

function fail(status: number, message: string): never {
  throw Object.assign(new Error(message), { status })
}

function validateText(value: string) {
  if (typeof value !== 'string' || !value.trim() || value.includes('\0')) {
    fail(400, 'Geçerli bir metin gir.')
  }
}

function knownSkill(value: Skill) {
  return value === 'discount' || value === 'python' || value === 'circuit'
}

type Session = {
  sourceId: SourceId
  profile: Profile
  issued: Question[]
  history: Attempt[]
}

const availableSkills: Skill[] = ['discount']

function snapshot(session: Session, current: Question): Snapshot {
  const { profile, issued, history } = session
  const result: Snapshot = {
    profile, current, history, sourceId: session.sourceId, availableSkills: [...availableSkills],
    progress: {
      discount: progress('discount', history, issued),
      python: progress('python', history, issued),
      circuit: progress('circuit', history, issued),
    },
  }
  return result
}

export function makeApi(db: DatabaseSync): Api {
  db.exec(`
    CREATE TABLE IF NOT EXISTS mentor_sources (
      profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
      source TEXT NOT NULL CHECK (source IN ('api', 'claude', 'codex'))
    ) STRICT
  `)

  function sourceFor(id: string): SourceId {
    validateText(id)
    const row = db.prepare(`
      SELECT source FROM profiles LEFT JOIN mentor_sources ON profiles.id = mentor_sources.profile_id
      WHERE profiles.id = ?
    `).get(id)
    if (!row) fail(404, 'Profil bulunamadı.')
    return (row.source ?? 'api') as SourceId
  }

  function transaction<T>(run: () => T, write = true): T {
    db.exec(write ? 'BEGIN IMMEDIATE' : 'BEGIN')
    try {
      const value = run()
      db.exec('COMMIT')
      return value
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK')
      throw error
    }
  }

  function profiles(): Profile[] {
    return db.prepare('SELECT id, alias, sample FROM profiles ORDER BY rowid').all()
      .map(row => ({ id: String(row.id), alias: String(row.alias), sample: Boolean(row.sample) }))
  }

  function load(id: string, questionId?: string) {
    validateText(id)
    const row = db.prepare('SELECT alias, sample, current_question_id FROM profiles WHERE id = ?').get(id)
    if (!row) fail(404, 'Profil bulunamadı.')
    if (questionId !== undefined && row.current_question_id !== questionId) {
      fail(409, 'Soru değişti.')
    }
    const profile = { id, alias: String(row.alias), sample: Boolean(row.sample) }
    const rows = db.prepare(`
      SELECT id, skill, stage, format, input, assisted FROM questions WHERE profile_id = ? ORDER BY seq
    `).all(id)
    const issued = rows.map(({ id, skill, stage, format, input }) =>
      ({ id, skill, stage, format, input: JSON.parse(String(input)) } as Question))
    const questions = new Map(issued.map(question => [question.id, question]))
    const current = questions.get(String(row.current_question_id))
    if (!current) throw new Error('Aktif soru bulunamadı.')
    const assisted = Boolean(rows.find(q => q.id === current.id)?.assisted)
    const history = db.prepare(`
      SELECT question_id, correct, assisted, independent FROM attempts WHERE profile_id = ? ORDER BY seq
    `).all(id).map(a => ({
      question: questions.get(String(a.question_id))!,
      correct: Boolean(a.correct), assisted: Boolean(a.assisted), independent: Boolean(a.independent),
    }))
    return { profile, history, issued, current, assisted, sourceId: sourceFor(id) }
  }

  function advance(session: Session, skill: Skill, pair?: Pair, assisted = false) {
    const id = session.profile.id
    let current: Question
    try {
      current = issue(skill, session.history, pair, session.issued)
    } catch (error) {
      if (error instanceof RangeError) fail(400, error.message)
      throw error
    }
    db.prepare(`
      INSERT INTO questions (profile_id, id, skill, stage, format, input, assisted) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, current.id, skill, current.stage, current.format, JSON.stringify(current.input), Number(assisted))
    db.prepare('UPDATE profiles SET current_question_id = ? WHERE id = ?').run(current.id, id)
    session.issued.push(current)
    return snapshot(session, current)
  }

  function open(id: string) {
    const session = load(id)
    return snapshot(session, session.current)
  }

  return {
    async profiles() {
      return profiles()
    },
    async create(alias) {
      validateText(alias)
      if (alias.length > 32) fail(400, 'Takma ad en fazla 32 karakter olabilir.')
      const profile = { id: crypto.randomUUID(), alias: alias.trim(), sample: false }
      return transaction(() => {
        db.prepare('INSERT INTO profiles (id, alias) VALUES (?, ?)').run(profile.id, profile.alias)
        return advance({ profile, history: [], issued: [], sourceId: 'api' }, 'discount')
      })
    },
    async open(id) {
      return transaction(() => open(id), false)
    },
    async select(id, skill, pair) {
      if (!availableSkills.includes(skill)) fail(400, 'Bu konu henüz hazır değil.')
      return transaction(() => {
        const session = load(id)
        if (pair !== undefined && (
          !pair || typeof pair !== 'object' || Array.isArray(pair) ||
          session.current.skill !== skill || session.current.stage !== 'check'
        )) fail(400, 'Fiyat yalnızca yeni indirim kontrolünde değiştirilebilir.')
        // Skipping a question after a hint must not turn the next one into unaided work.
        const { current, history } = session
        const helped = session.assisted && current.skill === skill &&
          !history.some(a => a.question.id === current.id)
        return advance(session, skill, pair, helped)
      })
    },
    async submit(id, questionId, attemptId, answer) {
      validateText(id)
      validateText(questionId)
      validateText(attemptId)
      return transaction(() => {
        // A successful retry targets an already answered question, so check it before freshness.
        const saved = db.prepare(`
          SELECT question_id, answer, response FROM attempts WHERE profile_id = ? AND id = ?
        `).get(id, attemptId)
        if (saved) {
          if (saved.question_id !== questionId || saved.answer !== JSON.stringify(answer)) {
            fail(409, 'Bu deneme farklı bir yanıtla kaydedildi.')
          }
          return JSON.parse(String(saved.response)) as Snapshot
        }
        const session = load(id, questionId)
        const { current, assisted } = session
        if (current.skill !== 'discount' || !('sale' in current.input) ||
            typeof answer !== 'number' || !Number.isSafeInteger(answer) || answer <= 0) {
          fail(400, 'Geçerli bir fiyat gir.')
        }
        const correct = original(current.input) === answer
        const independent = !assisted && current.stage !== 'practice'
        session.history.push({ question: current, correct, assisted, independent })
        const result = advance(session, current.skill)
        db.prepare(`
          INSERT INTO attempts (profile_id, id, question_id, answer, correct, assisted, independent, response)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, attemptId, questionId, JSON.stringify(answer), Number(correct), Number(assisted),
          Number(independent), JSON.stringify(result))
        return result
      })
    },
    async hint(id, questionId) {
      validateText(questionId)
      // Persist assistance before waiting; never hold a SQLite lock across a model call.
      const { sourceId, input } = transaction(() => {
        const { current, history, sourceId } = load(id, questionId)
        const { skill, format } = current
        const last = history.findLast(a => a.question.skill === skill)
        const input: MentorInput = { skill, format, error: 'none' }
        if (last && !last.correct) {
          input.error = 'other'
          const pair = last.question.input
          if ('sale' in pair) {
            const row = db.prepare('SELECT answer FROM attempts WHERE profile_id = ? AND question_id = ?')
              .get(id, last.question.id)
            const answer = row && JSON.parse(String(row.answer))
            if (typeof answer === 'number' && answer * 100 === pair.sale * (100 + pair.percent)) {
              input.error = 'added'
            }
          }
        }
        db.prepare('UPDATE questions SET assisted = 1 WHERE profile_id = ? AND id = ?').run(id, questionId)
        return { sourceId, input }
      })
      const reply = await hintFor(sourceId, input, questionId)
      load(id, questionId)
      return reply
    },
    sources: listSources,
    async useSource(id, source) {
      sourceFor(id)
      if (source !== 'api' && source !== 'claude' && source !== 'codex') fail(400, 'Geçersiz kaynak.')
      if (!(await listSources()).some(s => s.id === source && s.ready)) fail(400, 'Kaynak hazır değil.')
      db.prepare(`
        INSERT INTO mentor_sources(profile_id, source) VALUES (?, ?)
        ON CONFLICT(profile_id) DO UPDATE SET source = excluded.source
      `).run(id, source)
      return source
    },
    async suggest(tags, id) {
      if (!Array.isArray(tags) || !tags.every(knownSkill)) fail(400, 'Geçersiz konu.')
      const source = id === undefined ? 'api' : sourceFor(id)
      if (!tags.length) return [...availableSkills]
      // Prefer runnable lessons for mixed goals. The workspace also filters future paths.
      const active = availableSkills.filter(skill => tags.includes(skill))
      return suggestFor(source, active.length ? active : tags)
    },
    async classroom() {
      return transaction(() => profiles().map(profile => {
        const { history, progress, availableSkills } = open(profile.id)
        return { profile, history, progress, availableSkills }
      }), false)
    },
    async explain(id, skill) {
      if (!knownSkill(skill)) fail(400, 'Geçersiz konu.')
      const { sourceId, history } = transaction(() => load(id), false)
      return explainFor(sourceId, skill, history)
    },
  }
}
