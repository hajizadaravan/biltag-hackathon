import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mentorSource, openStore, setMentorSource } from '../src/server/store'
import { expect, it } from 'vitest'
import { original } from '../src/domain/discount'
import { progress } from '../src/domain/progress'
import { issue } from '../src/domain/questions'
import type { Attempt, Question } from '../src/shared/contracts'

function attempt(question: Question, correct: boolean): Attempt {
  return { question, correct, assisted: false, independent: true }
}

const opening = { percent: 25, sale: 180 }
const wrongText = attempt({
  id: 'first', skill: 'discount', stage: 'probe', format: 'text', input: opening,
}, false)
const wrongPlain = attempt({
  id: 'second', skill: 'discount', stage: 'probe', format: 'plain', input: { percent: 20, sale: 160 },
}, false)
const rightPlain = { ...wrongPlain, correct: true }
const check = attempt({
  id: 'check', skill: 'discount', stage: 'check', format: 'text', input: { percent: 10, sale: 180 },
}, true)
const samePairNewId = attempt({ ...check.question, input: opening }, true)
const helpedCheck = { ...check, assisted: true }
const missedCheck = attempt({
  ...check.question, id: 'miss', input: { percent: 40, sale: 180 },
}, false)
const practice = {
  ...attempt({ ...wrongText.question, id: 'shop', stage: 'practice', format: 'visual' }, true),
  independent: false,
}

function stateAfter(...history: Attempt[]) {
  return progress('discount', history).state
}

it('changes the price', () => expect(original({ percent: 40, sale: 180 })).toBe(300))
it('separates formats', () => expect(stateAfter(wrongText, rightPlain)).toBe('mixed'))
it('starts practice', () => expect(stateAfter(wrongText, wrongPlain)).toBe('practice'))
it('deduplicates by input', () => expect(stateAfter(wrongText, samePairNewId)).not.toBe('mastered'))
it('rejects a hint', () => expect(stateAfter(wrongText, helpedCheck)).not.toBe('mastered'))
it('accepts a new check', () => expect(stateAfter(wrongText, check)).toBe('mastered'))
it('keeps a later miss', () => expect(stateAfter(wrongText, check, missedCheck, practice)).toBe('retry'))
it('rejects zero divisor', () => expect(() => original({ percent: 100, sale: 180 })).toThrow())

it.each([[1, 99, 100], [90, 10000, 100000], [50, 1, 2]])(
  'accepts percent %i and sale %i at the boundaries', (percent, sale, expected) => {
    expect(original({ percent, sale })).toBe(expected)
  },
)

it.each([[0, 100], [91, 9], [12.5, 7], [50, 0], [50, 1.5], [50, 10001], [30, 100]])(
  'rejects invalid discount %s or sale %s', (percent, sale) => {
    expect(() => original({ percent, sale })).toThrow()
  },
)

it('starts a new profile with a unique text probe', () => {
  const first = issue('discount', [])
  expect(first).toMatchObject({ skill: 'discount', stage: 'probe', format: 'text', input: opening })
  expect(issue('discount', []).id).not.toEqual(first.id)
})

it('moves from text to plain to visual when independent answers differ', () => {
  expect(progress('discount', [])).toEqual({ state: 'new', next: 'probe', format: 'text' })
  expect(progress('discount', [wrongText])).toEqual({ state: 'retry', next: 'probe', format: 'plain' })
  expect(progress('discount', [wrongText, rightPlain])).toEqual({
    state: 'mixed', next: 'probe', format: 'visual',
  })
})

it('requires an initial probe before awarding mastery', () => {
  expect(stateAfter(check)).toBe('retry')
})

it('moves directly to a check after a correct probe', () => {
  expect(progress('discount', [{ ...wrongText, correct: true }])).toEqual({
    state: 'retry', next: 'check', format: 'text',
  })
})

it('keeps prior evidence separate from a helped or repeated probe', () => {
  const helped = { ...rightPlain, assisted: true }
  const repeated = attempt({ ...wrongPlain.question, input: opening }, false)
  expect(stateAfter(wrongText, helped)).toBe('retry')
  expect(stateAfter(wrongText, repeated)).toBe('retry')
  expect(stateAfter(wrongText, { ...rightPlain, independent: false })).toBe('retry')
})

it('requires a first independent check attempt even when the next answer is right', () => {
  const initialMiss = { ...check, correct: false }
  expect(stateAfter(wrongText, initialMiss, check)).toBe('retry')
  expect(stateAfter(wrongText, { ...check, independent: false })).toBe('retry')
  expect(stateAfter(wrongText, helpedCheck, check)).toBe('retry')
})

it('opens practice after a missed check and preserves the result through practice', () => {
  expect(progress('discount', [wrongText, missedCheck]).next).toBe('practice')
  expect(progress('discount', [wrongText, missedCheck, practice]).next).toBe('check')
  expect(stateAfter(wrongText, check, practice)).toBe('mastered')
})

it('disqualifies a previously issued unanswered pair, but counts the question itself once', () => {
  const history = [wrongText, check]
  const old = { ...check.question, id: 'skipped' }
  const issued = [wrongText.question, check.question]
  expect(progress('discount', history, issued).state).toBe('mastered')
  expect(progress('discount', history, [...issued, old]).state).toBe('mastered')
  expect(progress('discount', history, [old, ...issued]).state).toBe('retry')
  expect(progress('discount', history, [old]).state).toBe('retry')
})

it('keeps evidence in its own skill', () => {
  expect(progress('python', [wrongText, check])).toEqual({ state: 'new', next: 'probe', format: 'code' })
  expect(progress('circuit', [wrongText])).toEqual({ state: 'new', next: 'probe', format: 'lab' })
})

it('offers a shop exercise after the visual probe or two wrong answers, then a fresh check', () => {
  expect(issue('discount', [wrongText])).toMatchObject({
    stage: 'probe', format: 'plain', input: { percent: 20, sale: 160 },
  })
  const history = [wrongText, rightPlain]
  const visual = issue('discount', history)
  expect(visual).toMatchObject({ stage: 'probe', format: 'visual', input: { percent: 50, sale: 60 } })
  const shop = { stage: 'practice', format: 'visual', input: opening }
  expect(issue('discount', [wrongText, wrongPlain])).toMatchObject(shop)
  history.push(attempt(visual, true))
  expect(issue('discount', history)).toMatchObject(shop)
  expect(issue('discount', [...history, practice])).toMatchObject({
    stage: 'check', input: { percent: 10, sale: 180 },
  })
})

it('allows a new percent with the same sale, downgrading a reused pair to practice', () => {
  const history = [{ ...wrongText, correct: true }]
  const first = issue('discount', history)
  const changed = issue('discount', history, { percent: 40, sale: 180 }, [first])
  expect(changed).toMatchObject({ stage: 'check', input: { percent: 40, sale: 180 } })
  expect(issue('discount', history, opening)).toMatchObject({ stage: 'practice', input: opening })
  expect(issue('discount', history, { percent: 10, sale: 180 }, [first]).stage).toBe('practice')
  expect(stateAfter(...history, attempt(changed, true))).toBe('mastered')
})

it('rejects custom prices outside discount checks and invalid prices inside them', () => {
  expect(() => issue('discount', [], opening)).toThrow()
  expect(() => issue('python', [], opening)).toThrow()
  expect(() => issue('discount', [practice], { percent: 30, sale: 100 })).toThrow()
})

it('skips answered and unanswered prices after the default check has been shown', () => {
  const history = [{ ...wrongText, correct: true }]
  const issued: Question[] = []
  const seen = new Set(['25/180'])
  for (let i = 0; i < 12; i++) {
    const question = issue('discount', history, undefined, issued)
    expect(question.stage).toBe('check')
    const input = question.input
    if (!('percent' in input)) throw new Error('Missing price')
    const key = `${input.percent}/${input.sale}`
    expect(seen.has(key)).toBe(false)
    expect(original(input)).toBeGreaterThan(0)
    issued.push(question)
    seen.add(key)
  }
})

it('treats a reordered pair of Python cases as the same exercise', () => {
  const first = issue('python', [wrongText])
  const second = { percent: 40, sale: 180 }
  expect(first).toMatchObject({ stage: 'probe', format: 'code', input: { cases: [opening, second] } })
  const probe = attempt(first, true)
  const next = issue('python', [probe])
  expect(next).toMatchObject({
    stage: 'check', format: 'code', input: { cases: [{ percent: 50, sale: 60 }, { percent: 20, sale: 160 }] },
  })
  const repeated = attempt({ ...next, input: { cases: [second, opening] } }, true)
  expect(progress('python', [probe, repeated]).state).toBe('retry')
  expect(progress('python', [probe, attempt(next, true)]).state).toBe('mastered')
  expect(stateAfter(wrongText, probe, attempt(next, true))).toBe('retry')
})

it('checks the other lamp and falls back to practice once all configurations have been seen', () => {
  const first = issue('circuit', [])
  expect(first).toMatchObject({ stage: 'probe', format: 'lab', input: { wiring: 'parallel', removed: 'A' } })
  const history = [attempt(first, false)]
  const next = issue('circuit', history)
  expect(next).toMatchObject({ stage: 'check', format: 'lab', input: { wiring: 'parallel', removed: 'B' } })
  expect(progress('circuit', [...history, attempt(next, true)]).state).toBe('mastered')
  const issued: Question[] = [
    next,
    { ...first, id: 'seriesA', input: { wiring: 'series', removed: 'A' } },
    { ...first, id: 'seriesB', input: { wiring: 'series', removed: 'B' } },
  ]
  expect(issue('circuit', history, undefined, issued).stage).toBe('practice')
})

it('preserves the last independent check through later probes and practice', () => {
  const afterCheck = [wrongText, check, wrongPlain, practice]
  expect(stateAfter(...afterCheck)).toBe('mastered')
  expect(stateAfter(...afterCheck, missedCheck, wrongText, practice)).toBe('retry')
})

it('keeps the mixed evidence and opens the shop even after a hint on the visual probe', () => {
  const history = [wrongText, rightPlain]
  const visual = issue('discount', history)
  history.push({ ...attempt(visual, true), assisted: true, independent: false })
  expect(progress('discount', history)).toEqual({ state: 'mixed', next: 'practice', format: 'visual' })
})

it('requires the opposite lamp even when the first check was skipped', () => {
  const first = issue('circuit', [])
  const history = [attempt(first, true)]
  const skipped = issue('circuit', history)
  const replacement = issue('circuit', history, undefined, [first, skipped])
  expect(replacement).toMatchObject({ stage: 'check', input: { wiring: 'series', removed: 'B' } })
  const sameLamp = { ...replacement, input: { wiring: 'series', removed: 'A' } } as const
  expect(progress('circuit', [...history, attempt(sameLamp, true)]).state).toBe('retry')
  expect(issue('circuit', history, undefined, [first, skipped, replacement]).stage).toBe('practice')
})

it('restores the current question, help flag, unanswered questions and attempt after reopening', () => {
  const root = mkdtempSync(join(tmpdir(), 'esit-'))
  const path = join(root, '.data', 'esit.sqlite')
  try {
    const db = openStore(path)
    try {
      db.exec(`
        INSERT INTO profiles (id, alias) VALUES ('a', 'Ada'), ('b', 'Ada');
        INSERT INTO questions (profile_id, id, skill, stage, format, input, assisted) VALUES
          ('a','first','discount','probe','text','{"percent":25,"sale":180}',0),
          ('a','skipped','discount','check','text','{"percent":10,"sale":180}',0),
          ('a','current','discount','check','text','{"percent":40,"sale":180}',1);
        UPDATE profiles SET current_question_id = 'current' WHERE id = 'a';
        INSERT INTO attempts (profile_id,id,question_id,answer,correct,assisted,independent,response)
        VALUES ('a','try','first','240',1,0,1,'{"current":{"id":"skipped"}}');
      `)
    } finally {
      db.close()
    }
    const reopened = openStore(path)
    try {
      expect(reopened.prepare(`
        SELECT q.id, q.assisted FROM profiles p JOIN questions q
        ON p.id=q.profile_id AND p.current_question_id=q.id WHERE p.id='a'
      `).get()).toMatchObject({ id: 'current', assisted: 1 })
      expect(reopened.prepare('SELECT id FROM questions ORDER BY seq').all().map(q => q.id))
        .toEqual(['first', 'skipped', 'current'])
      expect(reopened.prepare('SELECT answer, response FROM attempts').get())
        .toMatchObject({ answer: '240', response: '{"current":{"id":"skipped"}}' })
    } finally {
      reopened.close()
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

it('isolates profile references and scopes a submission ID to its profile', () => {
  const db = openStore(':memory:')
  try {
    db.exec(`
      INSERT INTO profiles (id, alias) VALUES ('a','Ada'),('b','Ada');
      INSERT INTO questions (profile_id,id,skill,stage,format,input) VALUES
        ('a','one','discount','probe','text','{"percent":25,"sale":180}'),
        ('b','two','discount','probe','text','{"percent":25,"sale":180}');
    `)
    expect(() => db.exec("UPDATE profiles SET current_question_id='one' WHERE id='b'")).toThrow(/FOREIGN KEY/)
    const submit = db.prepare(`
      INSERT INTO attempts (profile_id,id,question_id,answer,correct,assisted,independent,response)
      VALUES (?,'try',?,'240',1,0,1,'{}')
    `)
    expect(() => submit.run('b', 'one')).toThrow(/FOREIGN KEY/)
    submit.run('a', 'one')
    expect(() => submit.run('a', 'one')).toThrow(/UNIQUE/)
    submit.run('b', 'two')
    expect(db.prepare('SELECT count(*) AS n FROM attempts').get()?.n).toBe(2)
  } finally {
    db.close()
  }
})

it('rolls back partial schema creation if initialization fails', () => {
  const root = mkdtempSync(join(tmpdir(), 'esit-'))
  const path = join(root, 'broken.sqlite')
  try {
    const incompatible = new DatabaseSync(path)
    incompatible.exec('CREATE TABLE attempts (legacy TEXT)')
    incompatible.close()
    expect(() => openStore(path)).toThrow(/no such column/)
    const db = new DatabaseSync(path)
    try {
      const tables = db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all()
      expect(tables.map(row => row.name)).toEqual(['attempts'])
    } finally {
      db.close()
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

it('keeps mentor selection separate per profile and rejects unknown sources', () => {
  const db = openStore(':memory:')
  try {
    db.exec("INSERT INTO profiles (id, alias) VALUES ('a','Ada'), ('b','Ada')")
    expect(mentorSource(db, 'a')).toBeNull()
    setMentorSource(db, 'a', 'api')
    setMentorSource(db, 'b', 'claude')
    expect(mentorSource(db, 'a')).toBe('api')
    setMentorSource(db, 'a', 'codex')
    expect(mentorSource(db, 'b')).toBe('claude')
    expect(() => setMentorSource(db, 'missing', 'api')).toThrow()
    expect(() => db.exec("UPDATE profiles SET mentor_source='unknown' WHERE id='a'")).toThrow(/CHECK/)
    expect(mentorSource(db, 'a')).toBe('codex')
  } finally {
    db.close()
  }
})

it('upgrades an existing Q2 database without losing questions, assistance or mentor selection', () => {
  const root = mkdtempSync(join(tmpdir(), 'esit-'))
  const path = join(root, 'existing.sqlite')
  try {
    const old = openStore(path)
    try {
      old.exec(`
        ALTER TABLE profiles DROP COLUMN mentor_source;
        INSERT INTO profiles (id, alias) VALUES ('a', 'Ada');
        INSERT INTO questions (profile_id,id,skill,stage,format,input,assisted)
        VALUES ('a','one','discount','check','text','{"percent":40,"sale":180}',1);
        UPDATE profiles SET current_question_id='one' WHERE id='a';
      `)
    } finally {
      old.close()
    }
    const upgraded = openStore(path)
    try {
      expect(mentorSource(upgraded, 'a')).toBeNull()
      setMentorSource(upgraded, 'a', 'claude')
    } finally {
      upgraded.close()
    }
    const reopened = openStore(path)
    try {
      expect(mentorSource(reopened, 'a')).toBe('claude')
      expect(reopened.prepare(`
        SELECT q.id, q.assisted FROM profiles p JOIN questions q
          ON p.id=q.profile_id AND p.current_question_id=q.id WHERE p.id='a'
      `).get()).toMatchObject({ id: 'one', assisted: 1 })
      expect(reopened.prepare('PRAGMA foreign_key_check').all()).toEqual([])
    } finally {
      reopened.close()
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
