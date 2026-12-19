'use client'

import React, { useEffect, useRef, useState } from 'react'
import type { Answer, Api, Pair, Profile, Skill, Snapshot } from '../shared/contracts'
import { Map, Icon, Status, subjects, skills, formats, titles, stages } from './Map'
import { Problem } from './Problem'
import { Shop } from './Shop'
import { Mentor } from './Mentor'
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
    <Icon name="mark" size={21} />
    EŞİT
  </strong>
)
type LoginProps = {
  api: Api
  enter: (snap: Snapshot, newProfile: boolean, skill?: Skill) => void
  teach: () => void
}
function Login({ api, enter, teach }: LoginProps) {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [alias, setAlias] = useState('')
  const [choice, setChoice] = useState<Skill>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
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
      enter(snap, !profile, choice)
    } catch {
      setError('Profil açılamadı. Tekrar dene.')
      setBusy(false)
    }
  }
  return (
    <div className={s.login}>
      <header>
        <Brand />
        <button onClick={teach}>
          <Icon name="school" />
          Sınıf görünümü
        </button>
      </header>
      <main>
        <div className={s.preview}>
          <Map
            active={choice}
            onSelect={(skill) => {
              setChoice(skill)
              input.current?.focus()
            }}
          />
        </div>
        <section className={s.signIn}>
          <h1>Öğrenme alanın</h1>
          <p>
            {choice
              ? titles[choice] + ' ile başlamak için profilini seç veya oluştur.'
              : 'Takma adınla kendi öğrenme yolunu oluştur.'}
          </p>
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
                ref={input}
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                maxLength={32}
                placeholder="Örn. Deniz"
                autoComplete="off"
              />
            </label>
            <button className={s.primary} disabled={busy || !alias.trim()}>
              Profil oluştur <Icon name="next" />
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
        </section>
      </main>
    </div>
  )
}
function Goal({ api, initial, select }: { api: Api; initial?: Skill; select: (skill: Skill) => void }) {
  const [text, setText] = useState('')
  const [suggestions, setSuggestions] = useState<Skill[]>(initial ? [initial] : [])
  const [message, setMessage] = useState(initial ? 'Seçtiğin ders' : '')
  const [busy, setBusy] = useState(false)
  async function suggest() {
    const tags = goal(text)
    if (!tags.length) {
      setMessage('Bu hedef için henüz bir yol yok. Bir ders seç.')
      setSuggestions(skills)
      return
    }
    setBusy(true)
    try {
      const result = (await api.suggest(tags)).filter((t) => tags.includes(t))
      setSuggestions(result.length ? result : tags)
      setMessage('Önerilen yol')
    } catch {
      setSuggestions(tags)
      setMessage('Hedefine uyan dersler')
    } finally {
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
        <button disabled={busy || !text.trim()} className={s.primary}>
          {busy ? 'Aranıyor…' : 'Yol öner'}
          <Icon name="next" />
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
  choice?: Skill
  exit: () => void
  teach: () => void
}
function Student({ api, initial, fresh, choice, exit, teach }: StudentProps) {
  const [snap, setSnap] = useState(initial)
  const [map, setMap] = useState(fresh || !!choice)
  const [intro, setIntro] = useState(fresh || !!choice)
  const [changed, setChanged] = useState<Skill>()
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [mobile, setMobile] = useState(() => window.innerWidth < 760)
  const [left, setLeft] = useState(() => window.innerWidth >= 760)
  const [right, setRight] = useState(() => window.innerWidth >= 1100)
  const [last, setLast] = useState('')
  const retry = useRef<{ id: string; key: string } | undefined>(undefined)
  const sideBtn = useRef<HTMLButtonElement>(null)
  const proofBtn = useRef<HTMLButtonElement>(null)
  const main = useRef<HTMLElement>(null)
  const { profile, current: q, progress } = snap
  const skill = q.skill
  const state = progress[skill].state
  const filter = skills.filter((k) =>
    (subjects[k] + ' ' + titles[k])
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
      if (window.innerWidth < 1100) setRight(false)
      if (window.innerWidth < 760) setLeft(false)
    }
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  function focusMain(showMap: boolean, key: Skill) {
    requestAnimationFrame(() => {
      const task = main.current?.querySelector('fieldset')
      const el = showMap
        ? main.current?.querySelector<HTMLElement>(`[data-node="${key}"]`)
        : (task?.querySelector<HTMLElement>('input[aria-label="Yanıtın (TL)"],textarea') ??
          task?.querySelector<HTMLElement>('input,select,button'))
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
      setChanged(answer === undefined ? undefined : skill)
      if (main.current) main.current.scrollTop = 0
      setSnap(next)
      setMap(false)
      setIntro(false)
      if (window.innerWidth < 760) setLeft(false)
      if (window.innerWidth < 1100) setRight(false)
      focusMain(false, next.current.skill)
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
    if (map) {
      setIntro(false)
      setChanged(undefined)
    }
    focusMain(!map, skill)
  }
  const mentor = (
    <Mentor api={api} snapshot={snap} onConflict={() => void update(() => api.open(profile.id))} />
  )
  const next = skills[skills.indexOf(skill) + 1]
  const mobileLeft = left && mobile
  const mobileRight = right && mobile
  return (
    <div
      className={s.shell}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (left && e.currentTarget.querySelector('aside')?.contains(e.target as Node)) closeLeft()
          else if (right) closeRight()
          else if (left) closeLeft()
        }
      }}
    >
      <aside className={s.side} hidden={!left}>
        <div className={s.row}>
          <Brand />
          <button aria-label="Dersleri kapat" onClick={closeLeft}>
            <Icon name="sidebar" />
          </button>
        </div>
        <label className={s.search}>
          <Icon name="search" />
          <input
            type="search"
            aria-label="Derslerde ara"
            placeholder="Derslerde ara"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <nav>
          {[false, true].map((done) => {
            const list = filter.filter((k) => (progress[k].state === 'mastered') === done)
            return (
              <div key={String(done)}>
                <small>
                  {done ? 'Tamamlananlar' : 'Devam edenler'}
                  <span>{list.length}</span>
                </small>
                {list.map((k) => (
                  <button key={k} disabled={busy} aria-current={k === skill} onClick={() => select(k)}>
                    <Icon name={k} />
                    <span>
                      {titles[k]}
                      <small>
                        {formats[progress[k].format]} · {stages[progress[k].next]}
                      </small>
                    </span>
                    <Status state={progress[k].state} compact />
                  </button>
                ))}
              </div>
            )
          })}
          {!filter.length && <small>Ders bulunamadı.</small>}
        </nav>
        <button onClick={teach}>
          <Icon name="school" />
          Sınıf görünümü
        </button>
        <button className={s.logout} onClick={exit} aria-label="Çıkış yap" title="Çıkış yap">
          <Icon name="user" />
          <span>{profile.alias}</span>
          {profile.sample && <small>Örnek</small>}
          <Icon name="exit" />
        </button>
      </aside>
      <div className={s.rest} hidden={mobileLeft}>
        <header hidden={mobileRight}>
          {!left && (
            <button
              ref={sideBtn}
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
          <span className={s.crumb}>
            {subjects[skill]} <span>/</span>
          </span>
          <strong>{titles[skill]}</strong>
          <button aria-pressed={map} onClick={toggleMap}>
            <Icon name="map" />
            Harita
          </button>
          <button
            ref={proofBtn}
            aria-pressed={right}
            onClick={() => {
              setRight(!right)
              if (!right)
                requestAnimationFrame(() =>
                  document.querySelector<HTMLButtonElement>('[aria-label="Kanıtları kapat"]')?.focus(),
                )
            }}
          >
            <Icon name="evidence" />
            <span>Kanıtlar</span>
          </button>
        </header>
        <div className={s.body}>
          <main ref={main} tabIndex={-1} hidden={mobileRight}>
            {error && <div role="alert">{error}</div>}
            <div hidden={!map} className={s.map}>
              {map && (
                <Map snapshot={snap} onSelect={select} active={skill} changed={changed} intro={intro} />
              )}
              <Goal api={api} initial={choice} select={select} />
            </div>
            <fieldset hidden={map} disabled={busy} className={s.task} key={q.id}>
              <div className={s.stream} aria-live="polite">
                {last && <span className={s.last}>{last}</span>}
                {state !== 'new' && (
                  <div className={s.row}>
                    <Status state={state} />
                    {state === 'mastered' &&
                      (next ? (
                        <button onClick={() => select(next)}>
                          {titles[next]} dersine geç <Icon name="next" />
                        </button>
                      ) : (
                        <button onClick={() => setRight(true)}>Sonuçları aç</button>
                      ))}
                  </div>
                )}
              </div>
              {skill === 'discount' ? (
                q.stage === 'practice' ? (
                  <Shop snapshot={snap} onAnswer={submit} mentor={mentor} />
                ) : (
                  <Problem
                    question={q}
                    onAnswer={submit}
                    mentor={mentor}
                    onChangePair={(pair) => select(skill, pair)}
                  />
                )
              ) : (
                <div className={s.tool}>
                  {skill === 'python' ? (
                    <Python key={q.id} question={q} profileId={profile.id} onAnswer={submit} />
                  ) : (
                    <Circuit key={q.id} question={q} onAnswer={submit} />
                  )}
                  {mentor}
                </div>
              )}
            </fieldset>
          </main>
          {right && <Evidence snapshot={snap} close={closeRight} />}
        </div>
      </div>
    </div>
  )
}
export function Workspace({ api }: { api: Api }) {
  const [session, setSession] = useState<{ initial: Snapshot; fresh: boolean; choice?: Skill }>()
  const [teacher, setTeacher] = useState(false)
  const teach = () => setTeacher(true)
  return (
    <div className={s.root}>
      <div hidden={teacher}>
        {session ? (
          <Student api={api} {...session} exit={() => setSession(undefined)} teach={teach} />
        ) : (
          <Login
            api={api}
            enter={(initial, fresh, choice) => setSession({ initial, fresh, choice })}
            teach={teach}
          />
        )}
      </div>
      {teacher && (
        <>
          <header className={s.teacher}>
            <Brand />
            <button onClick={() => setTeacher(false)}>
              Öğrenci görünümü <Icon name="exit" />
            </button>
          </header>
          <Classroom api={api} />
        </>
      )}
    </div>
  )
}
