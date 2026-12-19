import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export function openStore(path = process.env.ESIT_DB_PATH ?? '.data/esit.sqlite'): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path, { enableForeignKeyConstraints: true })
  try {
    db.exec(`
      PRAGMA busy_timeout = 5000;
      BEGIN IMMEDIATE;
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY,
        alias TEXT NOT NULL CHECK (length(trim(alias)) > 0),
        sample INTEGER NOT NULL DEFAULT 0 CHECK (sample IN (0, 1)),
        current_question_id TEXT,
        FOREIGN KEY (id, current_question_id) REFERENCES questions(profile_id, id)
      ) STRICT;

      -- Keep issuance order even when a learner switches questions without answering.
      CREATE TABLE IF NOT EXISTS questions (
        seq INTEGER PRIMARY KEY,
        profile_id TEXT NOT NULL REFERENCES profiles(id),
        id TEXT NOT NULL,
        skill TEXT NOT NULL CHECK (skill IN ('discount', 'python', 'circuit')),
        stage TEXT NOT NULL CHECK (stage IN ('probe', 'practice', 'check')),
        format TEXT NOT NULL CHECK (format IN ('text', 'plain', 'visual', 'code', 'lab')),
        input TEXT NOT NULL CHECK (json_valid(input)),
        assisted INTEGER NOT NULL DEFAULT 0 CHECK (assisted IN (0, 1)),
        UNIQUE (profile_id, id)
      ) STRICT;
      CREATE INDEX IF NOT EXISTS questions_history ON questions(profile_id, skill, seq);

      -- The saved response allows a retry to return the original snapshot after navigation.
      CREATE TABLE IF NOT EXISTS attempts (
        seq INTEGER PRIMARY KEY,
        profile_id TEXT NOT NULL,
        id TEXT NOT NULL,
        question_id TEXT NOT NULL,
        answer TEXT NOT NULL CHECK (json_valid(answer)),
        correct INTEGER NOT NULL CHECK (correct IN (0, 1)),
        assisted INTEGER NOT NULL CHECK (assisted IN (0, 1)),
        independent INTEGER NOT NULL CHECK (independent IN (0, 1)),
        response TEXT NOT NULL CHECK (json_valid(response)),
        UNIQUE (profile_id, id),
        FOREIGN KEY (profile_id, question_id) REFERENCES questions(profile_id, id)
      ) STRICT;
      CREATE INDEX IF NOT EXISTS attempts_history ON attempts(profile_id, seq);
    `)
    // Existing demo databases predate the per-profile mentor preference.
    const columns = db.prepare('PRAGMA table_info(profiles)').all()
    if (!columns.some(column => column.name === 'mentor_source')) {
      db.exec(`
        ALTER TABLE profiles ADD COLUMN mentor_source TEXT
          CHECK (mentor_source IN ('api', 'claude', 'codex'))
      `)
    }
    db.exec('COMMIT')
    return db
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK')
    db.close()
    throw error
  }
}

export type MentorSource = 'api' | 'claude' | 'codex'

// Null leaves the choice open until Q4 checks availability on this Mac.
export function mentorSource(db: DatabaseSync, profileId: string): MentorSource | null {
  const row = db.prepare('SELECT mentor_source FROM profiles WHERE id = ?').get(profileId)
  if (!row) throw new Error('Profil bulunamadı')
  return row.mentor_source as MentorSource | null
}

export function setMentorSource(db: DatabaseSync, profileId: string, source: MentorSource): void {
  const result = db.prepare('UPDATE profiles SET mentor_source = ? WHERE id = ?').run(source, profileId)
  if (!result.changes) throw new Error('Profil bulunamadı')
}
