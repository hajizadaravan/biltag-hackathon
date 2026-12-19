import type { DatabaseSync } from 'node:sqlite'
import type { Study, StudyAction } from '../shared/study'
import { reasonFor } from './sources'
import { generateLesson, generateTopics, respond } from './studyModel'

export class StudyError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

function invalid(): never {
  throw new StudyError(400, 'Çalışma bilgilerini kontrol et.')
}

function conflict(): never {
  throw new StudyError(409, 'Çalışma başka bir yerde değişti. Sayfayı yenile.')
}

function text(value: unknown, limit: number) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit || value.includes('\0')) invalid()
  return value.trim()
}

function parse(input: unknown): StudyAction {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid()
  const { action, profile, source, id, version, index, goal, text: message } = input as Record<string, unknown>
  const owner = text(profile, 128)
  if (action === 'list') return { action, profile: owner }
  if (source !== 'api' && source !== 'claude' && source !== 'codex') invalid()
  if (action === 'create') return { action, profile: owner, source, goal: text(goal, 500) }
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) invalid()
  const base = { profile: owner, id: text(id, 128), version }
  if (action === 'select') {
    if (typeof index !== 'number' || !Number.isSafeInteger(index) || index < 0) invalid()
    return { ...base, action, source, index }
  }
  if (action === 'ask' || action === 'submit') return { ...base, action, source, text: text(message, 8000) }
  invalid()
}

async function fromModel<T>(call: Promise<T>) {
  try {
    return await call
  } catch (error) {
    const invalidOutput = error instanceof Error && error.message === 'Geçersiz model yanıtı.'
    throw new StudyError(502, invalidOutput
      ? 'Modelin yanıtı çalışma biçimine uymadı. Tekrar dene veya modeli değiştir.'
      : reasonFor(error))
  }
}

export function makeStudy(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS studies (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL REFERENCES profiles(id),
      revision INTEGER NOT NULL,
      touched INTEGER NOT NULL,
      snapshot TEXT NOT NULL CHECK (json_valid(snapshot))
    ) STRICT;
    CREATE INDEX IF NOT EXISTS studies_recent ON studies(profile_id, touched DESC);
  `)
  // A per-profile sequence also orders edits committed in the same millisecond.
  const next = '(SELECT coalesce(max(touched), 0) + 1 FROM studies WHERE profile_id = ?)'
  const insert = db.prepare(`
    INSERT INTO studies (id, profile_id, revision, touched, snapshot) VALUES (?, ?, 1, ${next}, ?)
  `)
  const update = db.prepare(`
    UPDATE studies SET revision = revision + 1, touched = ${next}, snapshot = ?
    WHERE profile_id = ? AND id = ? AND revision = ?
  `)
  const find = db.prepare('SELECT snapshot FROM studies WHERE profile_id = ? AND id = ?')
  const list = db.prepare('SELECT snapshot FROM studies WHERE profile_id = ? ORDER BY touched DESC')
  const exists = db.prepare('SELECT 1 FROM profiles WHERE id = ?')

  return async (input: unknown): Promise<Study | Study[]> => {
    const req = parse(input)
    const { profile } = req
    if (!exists.get(profile)) throw new StudyError(404, 'Profil bulunamadı.')
    if (req.action === 'list') {
      return list.all(profile).map(row => JSON.parse(String(row.snapshot)) as Study)
    }
    const { source } = req
    if (req.action === 'create') {
      const topics = await fromModel(generateTopics(req.goal, source))
      const study = { id: crypto.randomUUID(), goal: req.goal, topics, current: 0, version: 1, source }
      insert.run(study.id, profile, profile, JSON.stringify(study))
      return study
    }

    const row = find.get(profile, req.id)
    if (!row) throw new StudyError(404, 'Çalışma bulunamadı.')
    const study: Study = JSON.parse(String(row.snapshot))
    if (req.version !== study.version) conflict()
    if (req.action === 'select') {
      const topic = study.topics[req.index]
      if (!topic) invalid()
      topic.lesson ??= await fromModel(generateLesson(study, req.index, source))
      study.current = req.index
    } else {
      const turn = await fromModel(respond(study, req.action, req.text, source))
      study.topics[study.current].turns.push(turn)
    }
    study.source = source
    study.version++
    // Compare again at commit time, without holding a lock while a provider runs.
    if (!update.run(profile, JSON.stringify(study), profile, req.id, req.version).changes) conflict()
    return study
  }
}
