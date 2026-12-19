'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Api, Attempt, Input, Pair, SchoolRow, Skill, Snapshot, State } from '../shared/contracts'
import { Icon, Roadmap, Status, formats, skills, stages, states, titles } from './Map'
import w from './Workspace.module.css'
import s from './Classroom.module.css'

/* Lower comes first. Format-dependent results and step-by-step practice need the teacher. */
const rank: Record<State, number> = { mixed: 0, practice: 1, retry: 2, new: 3, mastered: 3 }
const legend: State[] = ['new', 'retry', 'mixed', 'practice', 'mastered']
const phoneWidth = 760
const focusable =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]'
const needsAttention = (row: SchoolRow) =>
  skills.some((skill) => ['mixed', 'practice'].includes(row.progress[skill].state))

export function order(rows: SchoolRow[]) {
  const weight = (row: SchoolRow) => Math.min(...skills.map((k) => rank[row.progress[k].state]))
  const flagged = (row: SchoolRow) =>
    skills.filter((k) => rank[row.progress[k].state] === weight(row)).length
  return rows
    .map((row, index) => ({ row, index }))
    .sort(
      (a, b) =>
        weight(a.row) - weight(b.row) ||
        flagged(b.row) - flagged(a.row) ||
        a.index - b.index,
    )
    .map(({ row }) => row)
}

const pair = (p: Pair) => `%${p.percent} · ${p.sale} TL`
export function describe(input: Input) {
  if ('cases' in input) return input.cases.map(pair).join(' / ')
  if ('wiring' in input)
    return `${input.wiring === 'series' ? 'Seri' : 'Paralel'} · ${input.removed} lambası çıkarıldı`
  return pair(input)
}

function list(values: string[]) {
  return [...new Set(values)].join(', ')
}
export function reason(state: State, attempts: Attempt[]) {
  const last = attempts.at(-1)
  if (state === 'new') return 'Bu derste henüz deneme yok.'
  if (state === 'mastered') return 'Yeni bir soruyu ilk denemede ve ipucu almadan doğru çözdü.'
  if (state === 'practice')
    return 'İki farklı ilk soruda kendi başına yanlış yaptı, henüz doğru cevabı yok. Adım adım alıştırma açıldı.'
  if (state === 'mixed') {
    const own = attempts.filter((a) => a.independent && !a.assisted)
    const right = list(own.filter((a) => a.correct).map((a) => formats[a.question.format]))
    const wrong = list(own.filter((a) => !a.correct).map((a) => formats[a.question.format]))
    const detail = right && wrong ? ` ${right}: doğru. ${wrong}: yanlış.` : ''
    return `Kendi başına çözdüğü sorularda sonuç soru biçimine göre değişti.${detail} Bu bir tanı değil, farklı sayılarla yeniden bakılacak.`
  }
  if (last?.assisted) return 'Son soruyu ipucuyla çözdü. Yardım almadan yeni bir deneme gerekiyor.'
  if (last && !last.correct) return 'Son denemesi yanlış. Aynı beceri başka bir biçimde sorulacak.'
  return 'İlk soruyu doğru çözdü. Yeni bir soruyla doğrulanacak.'
}

function insights(rows: SchoolRow[]) {
  const having = (state: State) =>
    rows.filter((row) => skills.some((k) => row.progress[k].state === state)).length
  const hinted = rows.reduce((n, row) => n + row.history.filter((a) => a.assisted).length, 0)
  const facts: { state: State; text: string }[] = []
  const mixed = having('mixed')
  const practice = having('practice')
  const mastered = having('mastered')
  if (mixed) facts.push({ state: 'mixed', text: `${mixed} öğrencide sonuç soru biçimine göre değişti` })
  if (practice) facts.push({ state: 'practice', text: `${practice} öğrenci adım adım alıştırmada` })
  if (hinted) facts.push({ state: 'retry', text: `${hinted} deneme ipucuyla çözüldü` })
  if (mastered)
    facts.push({ state: 'mastered', text: `${mastered} öğrenci en az bir dersi kendi başına çözdü` })
  return facts
}

type Pick = { id: string; skill: Skill }
const suffix = (id: string) => '#' + id.slice(-4)

export function Classroom({ api, onExit }: { api: Api; onExit?: () => void }) {
  const [rows, setRows] = useState<SchoolRow[]>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [only, setOnly] = useState(false)
  const [picked, setPicked] = useState<Pick>()
  const [cursor, setCursor] = useState<[number, number]>([0, 0])
  const cells = useRef(new Map<string, HTMLButtonElement>())
  const opener = useRef<HTMLButtonElement | null>(null)
  const closer = useRef<HTMLButtonElement>(null)
  const [phone, setPhone] = useState(() => window.innerWidth < phoneWidth)
  useEffect(() => {
    const resize = () => setPhone(window.innerWidth < phoneWidth)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  useEffect(() => {
    let active = true
    setFailed(false)
    api.classroom().then(
      (data) => {
        if (active) setRows(data)
      },
      () => {
        if (active) setFailed(true)
      },
    )
    return () => {
      active = false
    }
  }, [api, retry])

  const sorted = useMemo(() => order(rows ?? []), [rows])
  const visible = only ? sorted.filter(needsAttention) : sorted
  const columns = rows?.find((r) => r.availableSkills)?.availableSkills ?? skills
  const aliases = useMemo(() => {
    const seen = new Map<string, number>()
    for (const row of rows ?? []) seen.set(row.profile.alias, (seen.get(row.profile.alias) ?? 0) + 1)
    return seen
  }, [rows])
  const twin = (row: SchoolRow) =>
    !row.profile.sample && (aliases.get(row.profile.alias) ?? 0) > 1
  const name = (row: SchoolRow) =>
    row.profile.alias +
    (twin(row) ? ' ' + suffix(row.profile.id) : row.profile.sample ? ' (Örnek)' : '')
  const row = rows?.find((r) => r.profile.id === picked?.id)
  /* On phones the evidence is a modal sheet: the page behind it is inert. */
  const modal = phone && !!row && !!picked

  useEffect(() => {
    if (picked) closer.current?.focus()
  }, [picked])

  function close() {
    // Commit first so the page behind the sheet is no longer inert when focus returns.
    flushSync(() => setPicked(undefined))
    const target = opener.current?.isConnected ? opener.current : null
    target?.focus()
  }
  useEffect(() => {
    if (!picked) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [picked])

  function move(event: React.KeyboardEvent, r: number, c: number) {
    const last = visible.length - 1
    const next: Record<string, [number, number]> = {
      ArrowRight: [r, Math.min(c + 1, columns.length - 1)],
      ArrowLeft: [r, Math.max(c - 1, 0)],
      ArrowDown: [Math.min(r + 1, last), c],
      ArrowUp: [Math.max(r - 1, 0), c],
      Home: event.ctrlKey ? [0, 0] : [r, 0],
      End: event.ctrlKey ? [last, columns.length - 1] : [r, columns.length - 1],
    }
    const to = next[event.key]
    if (!to) return
    event.preventDefault()
    setCursor(to)
    cells.current.get(to.join('-'))?.focus()
  }

  const attempts = rows?.reduce((n, r) => n + r.history.length, 0) ?? 0
  const flagged = sorted.filter(needsAttention).length
  const [cr, cc] = cursor[0] < visible.length ? cursor : [0, cursor[1]]

  return (
    <div className={s.shell}>
      <header className={w.top + ' ' + s.top} inert={modal || undefined}>
        <strong className={w.brand + ' ' + s.brand}>
          <Icon name="mark" size={17} />
          EŞİT
        </strong>
        <div className={s.heading}>
          <h1 className={w.lessonTitle}>Sınıf</h1>
          {rows && (
            <span className={w.label}>
              {rows.length} öğrenci · {attempts} deneme
            </span>
          )}
        </div>
        {onExit && (
          <button className={w.pill} onClick={onExit}>
            <Icon name="exit" size={13} />
            <span>Öğrenci görünümü</span>
          </button>
        )}
      </header>
      <div className={s.body} data-open={!!row}>
        <main className={s.main} inert={modal || undefined}>
          {failed ? (
            <div className={s.empty} role="alert">
              <p>Sınıf yüklenemedi.</p>
              <button type="button" className={w.primary} onClick={() => setRetry(retry + 1)}>
                Tekrar dene
              </button>
            </div>
          ) : !rows ? (
            <p className={s.empty + ' ' + w.label}>Sınıf yükleniyor…</p>
          ) : !rows.length ? (
            <div className={s.empty}>
              <h2>Henüz öğrenci yok</h2>
              <p>
                Öğrenciler takma adla profil açıp ilk soruyu çözünce burada birer satır olarak
                görünür.
              </p>
            </div>
          ) : (
            <>
              <section className={s.insights} aria-label="Sınıf özeti">
                {insights(rows).map((fact) => (
                  <p key={fact.state}>
                    <Status state={fact.state} compact />
                    {fact.text}
                  </p>
                ))}
                {!attempts && <p>Henüz deneme yok. İlk sorular çözülünce özet burada görünür.</p>}
              </section>
              <div className={s.toolbar}>
                <span className={w.label}>Dikkat isteyen önce</span>
                <div className={s.segment} role="radiogroup" aria-label="Öğrenci filtresi">
                  <label>
                    <input type="radio" name="only" checked={!only} onChange={() => setOnly(false)} />
                    <span>Tümü {rows.length}</span>
                  </label>
                  <label>
                    <input type="radio" name="only" checked={only} onChange={() => setOnly(true)} />
                    <span>Dikkat {flagged}</span>
                  </label>
                </div>
              </div>
              {visible.length ? (
                <table className={s.matrix} role="grid" aria-label="Öğrenciler ve dersler">
                  <thead>
                    <tr>
                      <th scope="col">Öğrenci</th>
                      {columns.map((skill) => (
                        <th scope="col" key={skill}>
                          <span>
                            <Icon name={skill} size={13} />
                            {titles[skill]}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((item, r) => {
                      const { profile, history, progress } = item
                      const lastSkill = history.at(-1)?.question.skill
                      return (
                        <tr key={profile.id} data-picked={picked?.id === profile.id || undefined}>
                          <th scope="row">
                            <span className={s.who}>
                              <span className={s.alias}>{profile.alias}</span>
                              {twin(item) && <span className={s.id}>{suffix(profile.id)}</span>}
                              {profile.sample && <small>Örnek</small>}
                            </span>
                            <span className={s.meta}>
                              {history.length} deneme
                              {lastSkill && ' · son: ' + titles[lastSkill]}
                            </span>
                          </th>
                          {columns.map((skill, c) => {
                            const own = history.filter((a) => a.question.skill === skill)
                            const { state } = progress[skill]
                            const isPicked = picked?.id === profile.id && picked.skill === skill
                            return (
                              <td key={skill}>
                                <button
                                  type="button"
                                  className={s.cell}
                                  data-state={state}
                                  aria-pressed={isPicked}
                                  aria-label={`${name(item)} · ${titles[skill]} · ${states[state]} · ${own.length} deneme`}
                                  tabIndex={cr === r && cc === c ? 0 : -1}
                                  ref={(node) => {
                                    if (node) cells.current.set(r + '-' + c, node)
                                    else cells.current.delete(r + '-' + c)
                                  }}
                                  onFocus={() => setCursor([r, c])}
                                  onKeyDown={(event) => move(event, r, c)}
                                  onClick={(event) => {
                                    opener.current = event.currentTarget
                                    setCursor([r, c])
                                    setPicked({ id: profile.id, skill })
                                  }}
                                >
                                  <span className={s.skill}>
                                    <Icon name={skill} size={13} />
                                    {titles[skill]}
                                  </span>
                                  <Status state={state} />
                                  {!!own.length && (
                                    <span className={s.trail}>
                                      <Trail attempts={own} />
                                      <span className={s.count}>{own.length}</span>
                                    </span>
                                  )}
                                </button>
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              ) : (
                <p className={s.none}>Şu an dikkat isteyen öğrenci yok.</p>
              )}
              <ul className={s.states} aria-label="Durumlar">
                {legend.map((state) => (
                  <li key={state}>
                    <Status state={state} />
                  </li>
                ))}
              </ul>
              <ul className={s.key} aria-label="Deneme işaretleri">
                <li data-mark="right">Doğru</li>
                <li data-mark="wrong">Yanlış</li>
                <li data-mark="hint">İpucuyla</li>
                <li>Ok tuşlarıyla gez, Enter ile kanıtları aç</li>
              </ul>
            </>
          )}
        </main>
        {row && picked && (
          <>
            <div className={s.scrim} aria-hidden="true" onClick={close} />
            <Evidence
              key={row.profile.id + picked.skill}
              row={row}
              skill={picked.skill}
              name={name(row)}
              api={api}
              closeRef={closer}
              close={close}
              modal={modal}
              onSkill={(skill) => setPicked({ id: row.profile.id, skill })}
            />
          </>
        )}
      </div>
    </div>
  )
}

function Trail({ attempts }: { attempts: Attempt[] }) {
  const shown = attempts.slice(-8)
  return (
    <span className={s.marks} aria-hidden="true">
      {attempts.length > shown.length && <span>+{attempts.length - shown.length}</span>}
      {shown.map((a, i) => (
        <i key={i} data-mark={a.assisted ? 'hint' : a.correct ? 'right' : 'wrong'} />
      ))}
    </span>
  )
}

type EvidenceProps = {
  row: SchoolRow
  skill: Skill
  name: string
  api: Api
  closeRef: React.RefObject<HTMLButtonElement | null>
  close: () => void
  modal: boolean
  onSkill: (skill: Skill) => void
}
function trap(event: React.KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab') return
  const nodes = [...event.currentTarget.querySelectorAll<HTMLElement>(focusable)].filter(
    (node) => node.tabIndex >= 0,
  )
  if (!nodes.length) return
  const first = nodes[0]
  const last = nodes[nodes.length - 1]
  const active = document.activeElement
  if (event.shiftKey && (active === first || !event.currentTarget.contains(active))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}
function Evidence({ row, skill, name, api, closeRef, close, modal, onSkill }: EvidenceProps) {
  const { profile, history, progress } = row
  const attempts = history.filter((a) => a.question.skill === skill)
  const { state, next, format } = progress[skill]
  const snapshot: Snapshot = {
    availableSkills: row.availableSkills,
    profile,
    history,
    progress,
    current: attempts.at(-1)?.question ?? {
      id: 'teacher-' + skill,
      skill,
      stage: next,
      format,
      input: { percent: 0, sale: 0 },
    },
  }
  return (
    <aside
      className={s.evidence}
      role="dialog"
      aria-modal={modal || undefined}
      aria-labelledby="evidence-title"
      onKeyDown={modal ? trap : undefined}
    >
      <div className={s.head}>
        <span className={w.label}>Kanıtlar</span>
        <button
          type="button"
          ref={closeRef}
          className={s.close}
          aria-label="Kanıtları kapat"
          onClick={close}
        >
          <Icon name="close" />
        </button>
      </div>
      <h2 id="evidence-title">
        {profile.alias}
        {name !== profile.alias && !profile.sample && <span>{suffix(profile.id)}</span>}
        {profile.sample && <small>Örnek</small>}
      </h2>
      <p className={s.subject}>
        <Icon name={skill} size={13} />
        {titles[skill]}
        <Status state={state} />
      </p>
      <p className={s.reason}>{reason(state, attempts)}</p>
      <dl className={s.next}>
        <dt className={w.label}>Sonraki adım</dt>
        <dd>
          {stages[next]} · {formats[format]}
        </dd>
      </dl>
      <h3 className={w.label}>
        Denemeler · {attempts.length}
      </h3>
      {attempts.length ? (
        <ol className={s.attempts}>
          {attempts.map(({ question, correct, assisted, independent }, i) => (
            <li key={question.id + '-' + i}>
              <span className={s.index}>{i + 1}</span>
              <span className={s.what}>
                <strong>
                  {formats[question.format]} · {stages[question.stage]}
                </strong>
                <code>{describe(question.input)}</code>
                <small>
                  {assisted ? 'İpucu aldı' : 'İpucu yok'} ·{' '}
                  {independent ? 'Bağımsız' : 'Alıştırma'}
                </small>
              </span>
              <span className={s.result} data-mark={correct ? 'right' : 'wrong'}>
                {correct ? 'Doğru' : 'Yanlış'}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className={s.reason}>İlk soruyu çözünce denemeler burada sırayla görünür.</p>
      )}
      <Advice api={api} id={profile.id} skill={skill} />
      <div className={s.mini}>
        <span className={w.label}>Yol haritası</span>
        <Roadmap
          snapshot={snapshot}
          onSelect={onSkill}
          size="mini"
          label={name + ' · yol haritası'}
        />
      </div>
    </aside>
  )
}

function Advice({ api, id, skill }: { api: Api; id: string; skill: Skill }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])
  async function ask() {
    setBusy(true)
    setFailed(false)
    try {
      const answer = await api.explain(id, skill)
      if (live.current) setText(answer)
    } catch {
      if (live.current) setFailed(true)
    } finally {
      if (live.current) setBusy(false)
    }
  }
  return (
    <section className={s.advice} aria-live="polite" aria-busy={busy}>
      <span className={w.label}>Öneri</span>
      {text ? (
        <p>{text}</p>
      ) : (
        <>
          {failed && <p className={s.error}>Öneri alınamadı. Biraz sonra tekrar dene.</p>}
          <button type="button" className={w.primary} onClick={ask} disabled={busy}>
            {busy ? 'Hazırlanıyor…' : failed ? 'Tekrar dene' : 'Öneri al'}
          </button>
        </>
      )}
    </section>
  )
}
