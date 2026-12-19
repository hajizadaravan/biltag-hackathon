'use client'

import React, { useEffect, useRef, useState } from 'react'
import type { Answer, Api, Pair, Profile, Skill, Snapshot } from '../shared/contracts'
import {
  Map,
  Icon,
  Roadmap,
  Status,
  progressShare,
  phases,
  focusStep,
  steps,
  subjects,
  skills,
  formats,
  titles,
  stages,
  states,
} from './Map'
import { Ago, Elapsed, Lesson } from './Lesson'
import { Problem } from './Problem'
import { Shop } from './Shop'
import { Mentor, MentorBar } from './Mentor'
import { Python } from './Python'
import { Circuit } from './Circuit'
import { Classroom } from './Classroom'
import s from './Workspace.module.css'

export function goal(input: string) {
  const text = input.toLocaleLowerCase('tr-TR')
  const terms = {
    discount: ['lgs', 'matematik', 'yüzde'],
    python: ['python', 'kod'],
    circuit: ['devre', 'elektrik'],
  }
  return skills.filter((skill) => terms[skill].some((term) => text.includes(term)))
}
const Brand = () => (
  <strong className={s.brand}>
    <Icon name="mark" size={17} />
    EŞİT
  </strong>
)
type LoginProps = {
  api: Api
  enter: (snap: Snapshot, newProfile: boolean) => void
  teach: () => void
}
function Login({ api, enter, teach }: LoginProps) {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [alias, setAlias] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let live = true
    api.profiles().then(
      (p) => {
        if (live) setProfiles(p)
      },
      () => {
        if (live) setError('Profiller yüklenemedi. Sayfayı yenile.')
      },
    )
    return () => {
      live = false
    }
  }, [api])
  async function login(profile?: Profile) {
    if (busy || (!profile && !alias.trim())) return
    setBusy(true)
    try {
      const snap = await (profile ? api.open(profile.id) : api.create(alias.trim()))
      enter(snap, !profile)
    } catch {
      setError('Profil açılamadı. Tekrar dene.')
      setBusy(false)
    }
  }
  return (
    <div className={s.login}>
      <main className={s.signIn}>
        <h1>
          <Brand />
        </h1>
        <p>Takma adınla kendi öğrenme yolunu oluştur.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void login()
          }}
        >
          <label>
            Takma ad
            <input
              required
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              maxLength={32}
              placeholder="Örn. Deniz"
              autoComplete="off"
            />
          </label>
          <button className={s.primary} disabled={busy || !alias.trim()}>
            Profil oluştur
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
        {!!profiles.length && (
          <>
            <small>Kaldığın yerden devam et</small>
            <div className={s.profiles}>
              {profiles.map((p) => (
                <button key={p.id} disabled={busy} onClick={() => login(p)}>
                  <Icon name="user" />
                  <span>{p.alias}</span>
                  {p.sample && <small>Örnek</small>}
                  <Icon name="next" />
                </button>
              ))}
            </div>
          </>
        )}
        <button className={s.teachLink} onClick={teach}>
          <Icon name="school" />
          Sınıf görünümü
        </button>
      </main>
    </div>
  )
}
function Goal({
  profileId,
  available,
  api,
  select,
  onPath,
}: {
  api: Api
  select: (skill: Skill) => void
  profileId: string
  available: Skill[]
  onPath: () => void
}) {
  const [text, setText] = useState('')
  const [suggestions, setSuggestions] = useState<Skill[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function suggest() {
    const tags = goal(text).filter(skill => available.includes(skill))
    if (!tags.length) {
      setMessage('Bu hedef için henüz bir yol yok. Bir ders seç.')
      setSuggestions(available)
      return
    }
    setBusy(true)
    try {
      const result = (await api.suggest(tags, profileId)).filter((t) => tags.includes(t))
      setSuggestions(result.length ? result : tags)
      setMessage('Önerilen yol')
    } catch {
      setSuggestions(tags)
      setMessage('Hedefine uyan dersler')
    } finally {
      onPath()
      setBusy(false)
    }
  }
  return (
    <div className={s.goal}>
      {suggestions.length ? (
        <div aria-live="polite" className={s.recommend}>
          <small>{message}</small>
          {suggestions.map((skill) => (
            <button key={skill} onClick={() => select(skill)}>
              <Icon name={skill} />
              {titles[skill]} <strong>Başla</strong>
              <Icon name="next" />
            </button>
          ))}
        </div>
      ) : (
        <button
          disabled={busy}
          onClick={() => {
            setText('LGS matematikte yüzdeler')
            setSuggestions(['discount'])
            setMessage('Seçtiğin ders')
            onPath()
          }}
        >
          <Icon name="discount" />
          LGS matematikte yüzdeler
        </button>
      )}
      <form
        className={s.composer}
        onSubmit={(e) => {
          e.preventDefault()
          void suggest()
        }}
      >
        <input
          aria-label="Hedefin"
          disabled={busy}
          placeholder="Ne öğrenmek istiyorsun?"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setSuggestions([])
          }}
        />
        <button disabled={busy || !text.trim()} className={s.send} title="Yol öner">
          <span className={s.sr}>{busy ? 'Aranıyor…' : 'Yol öner'}</span>
          <Icon name="send" />
        </button>
      </form>
    </div>
  )
}
function Evidence({ snapshot, close }: { snapshot: Snapshot; close: () => void }) {
  const { skill } = snapshot.current
  const { state } = snapshot.progress[skill]
  const attempts = snapshot.history.filter((a) => a.question.skill === skill)
  const reasons = {
    new: 'İlk soruyu çözünce denemelerin burada görünecek.',
    mixed: 'Farklı soru biçimlerinde farklı sonuçlar aldın. Yeni bir örnekle tekrar deneyelim.',
    practice: 'İki farklı soruda zorlandın. Şimdi adım adım çalışalım.',
    retry: 'Yeni bir soruyu ipucu almadan çözmeyi dene.',
    mastered: 'Yeni bir soruyu yardım almadan doğru çözdün.',
  }
  return (
    <aside className={s.evidence} aria-label="Kanıtlar">
      <div className={s.row}>
        <strong>Kanıtlar</strong>
        <button aria-label="Kanıtları kapat" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <small>{titles[skill]}</small>
      <Status state={state} />
      <p>{reasons[state]}</p>
      <hr />
      <strong>Son denemeler</strong>
      {!attempts.length && <p>Henüz deneme yok.</p>}
      {attempts
        .slice()
        .reverse()
        .map(({ question: q, assisted, independent, correct }, i) => (
          <div key={q.id + i} className={s.attempt}>
            <div className={s.row}>
              <span>{formats[q.format]}</span>
              <span data-result={correct}>{correct ? '✓ Doğru' : '× Yanlış'}</span>
            </div>
            {'sale' in q.input && (
              <small>
                %{q.input.percent} indirim · {q.input.sale} TL
              </small>
            )}
            <small>
              {assisted ? 'İpuçlu' : independent ? 'İpucusuz · Bağımsız' : 'İpucusuz · Alıştırma'}
            </small>
          </div>
        ))}
      <hr />
      <strong>Sonraki adım</strong>
      <p>
        {snapshot.current.stage === 'practice' && skill === 'discount'
          ? 'Mağaza projesi'
          : stages[snapshot.current.stage] + ' · ' + formats[snapshot.current.format]}
      </p>
    </aside>
  )
}

type StudentProps = {
  api: Api
  initial: Snapshot
  fresh: boolean
  exit: () => void
  teach: () => void
}
type Kind = 'lesson' | 'practice' | 'all'
const upcoming = ['magaza', 'bilesik', 'test']
const kinds: Array<[Kind, string]> = [
  ['lesson', 'Ders'],
  ['practice', 'Pratik'],
  ['all', 'Tümü'],
]
function Ring({ value }: { value: number }) {
  const r = 7
  const length = 2 * Math.PI * r
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className={s.ring}>
      <circle cx="9" cy="9" r={r} />
      <circle cx="9" cy="9" r={r} strokeDasharray={`${length * value} ${length}`} />
    </svg>
  )
}
function Student({ api, initial, fresh, exit, teach }: StudentProps) {
  const [snap, setSnap] = useState(initial)
  const [map, setMap] = useState(fresh)
  const [intro, setIntro] = useState(fresh)
  const [pathVersion, setPathVersion] = useState(0)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<Kind>('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [mobile, setMobile] = useState(() => window.innerWidth < 760)
  const [left, setLeft] = useState(() => window.innerWidth >= 760)
  const [right, setRight] = useState(false)
  const [settings, setSettings] = useState(false)
  const [notify, setNotify] = useState<Record<string, boolean>>({})
  const [last, setLast] = useState('')
  const [since, setSince] = useState(() => Date.now())
  const [seen, setSeen] = useState<Partial<Record<Skill, number>>>(() => ({
    [initial.current.skill]: Date.now(),
  }))
  const retry = useRef<{ id: string; key: string } | undefined>(undefined)
  const sideBtn = useRef<HTMLButtonElement>(null)
  const proofBtn = useRef<HTMLButtonElement>(null)
  const main = useRef<HTMLElement>(null)
  const mapView = useRef<HTMLDivElement>(null)
  const { profile, current: q, progress } = snap
  const skill = q.skill
  const state = progress[skill].state
  const kindOf = (k: Skill) => (progress[k].next === 'practice' ? 'practice' : 'lesson')
  const available = snap.availableSkills ?? skills
  const filter = available.filter(
    (k) =>
      (kind === 'all' || kindOf(k) === kind) &&
      (subjects[k] + ' ' + titles[k])
        .toLocaleLowerCase('tr-TR')
        .includes(query.trim().toLocaleLowerCase('tr-TR')),
  )
  const attempts = snap.history.filter((a) => a.question.skill === skill).length
  const phase = phases(snap)
  const queued = steps.filter(
    (step) =>
      step.skill && available.includes(step.skill) &&
      upcoming.includes(step.id) &&
      step.id !== focusStep(snap, step.skill) &&
      (phase[step.id] === 'open' || phase[step.id] === 'later') &&
      (kind === 'all' || (step.id === 'bilesik' ? 'lesson' : 'practice') === kind) &&
      (step.label + ' ' + titles[step.skill])
        .toLocaleLowerCase('tr-TR')
        .includes(query.trim().toLocaleLowerCase('tr-TR')),
  )
  function closeRight() {
    setRight(false)
    requestAnimationFrame(() => proofBtn.current?.focus())
  }
  function closeLeft() {
    setLeft(false)
    requestAnimationFrame(() => sideBtn.current?.focus())
  }
  useEffect(() => {
    let width = window.innerWidth
    const resize = () => {
      if (width === window.innerWidth) return
      width = window.innerWidth
      setMobile(window.innerWidth < 760)
      if (window.innerWidth < 760) setLeft(false)
    }
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  function focusMain(showMap: boolean) {
    requestAnimationFrame(() => {
      const task = main.current?.querySelector('fieldset')
      if (!showMap && task?.contains(document.activeElement)) return
      const el = showMap
        ? mapView.current?.querySelector<HTMLElement>('[data-current]')
        : (task?.querySelector<HTMLElement>('input[aria-label="Yanıtın (TL)"],textarea') ??
          task?.querySelector<HTMLElement>('[data-work] :is(input,select,button)'))
      const target = el ?? main.current
      target?.focus({ preventScroll: true })
    })
  }
  async function update(load: () => Promise<Snapshot>, answer?: Answer) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      let next: Snapshot
      try {
        next = await load()
      } catch (err) {
        const status = (err as { status?: number })?.status
        if (status !== 409) {
          setError(
            status === 400
              ? 'Bu değerler geçersiz. Tam sayı sonuç veren bir soru seç.'
              : 'Kaydedilemedi. Çalışman burada, tekrar dene.',
          )
          return
        }
        next = await api.open(profile.id)
        setError('Soru değişmiş. Güncel soru açıldı.')
        answer = undefined
      }
      retry.current = undefined
      const attempt = next.history.find((a) => a.question.id === q.id)
      const summary = Array.isArray(answer)
        ? answer.map((value) => value.toLocaleString('tr-TR') + ' TL').join(' / ') + ' · '
        : typeof answer === 'number' && next.current.stage !== 'check'
          ? answer + ' TL · '
          : ''
      setLast(
        answer !== undefined && attempt ? summary + (attempt.correct ? 'Doğru' : 'Bu kez olmadı') : '',
      )
      if (main.current) main.current.scrollTop = 0
      if (next.current.id !== q.id) setSince(Date.now())
      setSeen((times) => ({ ...times, [next.current.skill]: Date.now() }))
      setSnap(next)
      setMap(false)
      setIntro(false)
      if (window.innerWidth < 760) setLeft(false)
      if (window.innerWidth < 1100) setRight(false)
      focusMain(false)
    } catch {
      setError('Soru yüklenemedi. Tekrar dene.')
    } finally {
      setBusy(false)
    }
  }
  function select(key: Skill, pair?: Pair) {
    void update(() =>
      key === skill && !pair ? Promise.resolve(snap) : api.select(profile.id, key, pair),
    )
  }
  function submit(answer: Answer) {
    const key = JSON.stringify([q.id, answer])
    if (retry.current?.key !== key) retry.current = { key, id: crypto.randomUUID() }
    const id = retry.current.id
    void update(() => api.submit(profile.id, q.id, id, answer), answer)
  }
  function toggleMap() {
    setMap(!map)
    setError('')
    if (map) setIntro(false)
    if (!map && window.innerWidth < 760) setLeft(false)
    focusMain(!map)
  }
  function openLesson() {
    setError('')
    if (window.innerWidth < 760) setLeft(false)
    if (!map) setMap(true)
    requestAnimationFrame(() =>
      document.querySelector<HTMLInputElement>('[aria-label="Hedefin"]')?.focus(),
    )
  }
  function practice() {
    const weak = available.find((k) => ['retry', 'practice', 'mixed'].includes(progress[k].state))
    select(weak ?? skill)
  }
  const mentor = (
    <Mentor api={api} snapshot={snap} onConflict={() => void update(() => api.open(profile.id))} />
  )
  const next = available[available.indexOf(skill) + 1]
  const mobileLeft = left && mobile
  const mobileRight = right && mobile
  const jobs = [
    {
      id: 'question',
      icon: 'pulse' as const,
      title: titles[skill],
      text: busy ? 'cevap kontrol ediliyor' : 'soru hazırlanıyor',
      time: <Elapsed key={since} since={since} />,
    },
    {
      id: 'evidence',
      icon: 'evidence' as const,
      title: 'Kanıt özeti',
      text: attempts ? attempts + ' deneme okundu' : 'ilk deneme bekleniyor',
      time: attempts ? 'hazır' : '—',
    },
  ]
  const mode = map ? 'Harita' : q.stage === 'practice' ? 'Pratik' : 'Ders'
  const share = progressShare(snap)
  return (
    <div
      className={s.shell}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (settings) setSettings(false)
          else if (left && e.currentTarget.querySelector('aside')?.contains(e.target as Node))
            closeLeft()
          else if (right) closeRight()
          else if (left) closeLeft()
        }
      }}
    >
      <aside className={s.side} hidden={!left}>
        <div className={s.sideTop}>
          <Brand />
          <button aria-label="Dersleri kapat" title="Kenar çubuğunu kapat" onClick={closeLeft}>
            <Icon name="sidebar" />
          </button>
        </div>
        <div className={s.acts}>
          <button className={s.act} aria-label="Yeni ders" disabled={busy} onClick={openLesson}>
            <Icon name="plus" size={13} />
            Ders
          </button>
          <button className={s.act} disabled={busy} onClick={practice}>
            <Icon name="practice" size={13} />
            Pratik
          </button>
        </div>
        <div className={s.sessions}>
          <span className={s.label}>Oturumlar</span>
          <label className={s.search}>
            <Icon name="search" size={13} />
            <input
              type="search"
              aria-label="Derslerde ara"
              placeholder="Ara…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className={s.segment} role="radiogroup" aria-label="Oturum türü">
          {kinds.map(([id, label]) => (
            <label key={id}>
              <input
                type="radio"
                name="session-kind"
                checked={kind === id}
                onChange={() => setKind(id)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <nav aria-label="Oturumlar">
          {filter.map((k) => (
            <button
              key={k}
              disabled={busy}
              aria-current={k === skill && !map}
              onClick={() => select(k)}
            >
              <span className={s.title}>{titles[k]}</span>
              <small className={s.meta}>
                {k === skill && !map ? 'Cevabını bekliyor' : states[progress[k].state]} ·{' '}
                <Ago at={seen[k]} />
              </small>
            </button>
          ))}
          {queued.map((step) => (
            <button
              key={step.id}
              disabled={busy}
              data-later={phase[step.id] === 'later'}
              onClick={() => step.skill && select(step.skill)}
            >
              <span className={s.title}>{step.label}</span>
              <small className={s.meta}>
                {titles[step.skill!]} · {phase[step.id] === 'open' ? 'sırada' : 'sonra açılır'}
              </small>
            </button>
          ))}
          {!filter.length && !queued.length && (
            <small className={s.none}>
              {query.trim() ? 'Ders bulunamadı.' : 'Bu türde oturum yok.'}
            </small>
          )}
        </nav>
        <section className={s.jobs} aria-label="Arka plan işleri">
          <div className={s.jobsHead}>
            <span className={s.label}>
              <Icon name="pulse" size={12} />
              Arka plan işleri
            </span>
            <span className={s.label}>{jobs.length} iş</span>
          </div>
          {jobs.map((job) => (
            <div key={job.id} className={s.job}>
              <Icon name={job.icon} size={14} />
              <span>
                <strong>{job.title}</strong>
                <small>{job.text}</small>
              </span>
              <small className={s.time}>{job.time}</small>
              <input
                type="checkbox"
                aria-label={job.title + ' bitince bildir'}
                title="Bitince bildir"
                checked={!!notify[job.id]}
                onChange={(e) => setNotify({ ...notify, [job.id]: e.target.checked })}
              />
            </div>
          ))}
        </section>
        <div className={s.sideFoot}>
          <button className={s.act} onClick={teach}>
            <Icon name="school" size={13} />
            Sınıf görünümü
          </button>
          {settings && (
            <div className={s.settings} id="settings">
              <span>
                <Icon name="user" size={13} />
                {profile.alias}
                {profile.sample && <small>Örnek</small>}
              </span>
              <button onClick={exit}>
                <Icon name="exit" size={13} />
                Çıkış yap
              </button>
            </div>
          )}
          <button
            className={s.act}
            aria-expanded={settings}
            aria-controls="settings"
            onClick={() => setSettings(!settings)}
          >
            <Icon name="gear" size={13} />
            Ayarlar
            <span className={s.alias}>{profile.alias}</span>
          </button>
        </div>
      </aside>
      <div className={s.rest} hidden={mobileLeft}>
        <header className={s.top} hidden={mobileRight}>
          {!left && (
            <button
              ref={sideBtn}
              className={s.iconBtn}
              aria-label="Dersleri aç"
              onClick={() => {
                setLeft(true)
                if (window.innerWidth < 760) setRight(false)
                requestAnimationFrame(() =>
                  document.querySelector<HTMLInputElement>('[aria-label="Derslerde ara"]')?.focus(),
                )
              }}
            >
              <Icon name="sidebar" />
            </button>
          )}
          <h1 className={s.lessonTitle}>{map ? 'Harita' : titles[skill]}</h1>
          <button
            ref={proofBtn}
            className={s.pill}
            aria-pressed={right}
            onClick={() => {
              setRight(!right)
              if (!right)
                requestAnimationFrame(() =>
                  document.querySelector<HTMLButtonElement>('[aria-label="Kanıtları kapat"]')?.focus(),
                )
            }}
          >
            <Icon name="evidence" size={13} />
            <span>Kanıtlar</span>
          </button>
          <button className={s.pill} aria-pressed={map} onClick={toggleMap}>
            <Icon name="plan" size={13} />
            <span>Plan</span>
          </button>
          <span
            className={s.mode}
            role="img"
            aria-label={`${mode} · ${titles[skill]} yolunun %${Math.round(share * 100)} kadarı`}
          >
            <Ring value={share} />
            <span>{mode}</span>
          </span>
        </header>
        <div className={s.body}>
          <main ref={main} tabIndex={-1} hidden={mobileRight}>
            {error && <div role="alert">{error}</div>}
            <div hidden={!map} className={s.map} ref={mapView}>
              {map && (
                <Map
                  version={pathVersion}
                  snapshot={snap}
                  onSelect={select}
                  onResults={() => setRight(true)}
                  intro={intro}
                >
                  <Goal
                    profileId={profile.id}
                    available={available}
                    api={api}
                    select={select}
                    onPath={() => {
                      setIntro(true)
                      setPathVersion((version) => version + 1)
                    }}
                  />
                </Map>
              )}
            </div>
            <fieldset hidden={map} disabled={busy} className={s.lesson} key={q.id}>
              <div className={s.prose}>
                <div className={s.stream} aria-live="polite">
                  {state !== 'new' && <Status state={state} />}
                  {state === 'mastered' &&
                    (next ? (
                      <button className={s.nextBtn} onClick={() => select(next)}>
                        {titles[next]} dersine geç <Icon name="next" />
                      </button>
                    ) : (
                      <button className={s.nextBtn} onClick={() => setRight(true)}>
                        Sonuçları aç
                      </button>
                    ))}
                  {last && <span className={s.last}>{last}</span>}
                </div>
                <Lesson question={q} />
              </div>
              <div className={s.work} data-work>
                {skill === 'discount' && q.stage !== 'practice' ? (
                  <Problem
                    question={q}
                    onAnswer={submit}
                    mentor={mentor}
                    onChangePair={(pair) => select(skill, pair)}
                  />
                ) : (
                  <div className={s.panel}>
                    {skill === 'discount' ? (
                      <Shop snapshot={snap} onAnswer={submit} mentor={mentor} />
                    ) : (
                      <>
                        {skill === 'python' ? (
                          <Python key={q.id} question={q} profileId={profile.id} onAnswer={submit} />
                        ) : (
                          <Circuit key={q.id} question={q} onAnswer={submit} />
                        )}
                        {mentor}
                      </>
                    )}
                  </div>
                )}
                <MentorBar
                  key={profile.id}
                  api={api}
                  snapshot={snap}
                  onSource={(sourceId) =>
                    setSnap((now) => (now.profile.id === profile.id ? { ...now, sourceId } : now))
                  }
                />
              </div>
              <div className={s.mini}>
                <span className={s.label}>Yol haritası</span>
                <Roadmap
                  snapshot={snap}
                  onSelect={select}
                  onResults={() => setRight(true)}
                  size="mini"
                  label="Yol haritası"
                />
              </div>
            </fieldset>
          </main>
          {right && <Evidence snapshot={snap} close={closeRight} />}
        </div>
      </div>
    </div>
  )
}
export function Workspace({ api }: { api: Api }) {
  const [session, setSession] = useState<{ initial: Snapshot; fresh: boolean }>()
  const [teacher, setTeacher] = useState(false)
  const teach = () => setTeacher(true)
  return (
    <div className={s.root} lang="tr">
      <div hidden={teacher}>
        {session ? (
          <Student api={api} {...session} exit={() => setSession(undefined)} teach={teach} />
        ) : (
          <Login api={api} enter={(initial, fresh) => setSession({ initial, fresh })} teach={teach} />
        )}
      </div>
      {teacher && <Classroom api={api} onExit={() => setTeacher(false)} />}
    </div>
  )
}
