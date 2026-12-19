'use client'

import { useEffect, useRef, useState } from 'react'
import type { Api, SchoolRow, Skill } from '../shared/contracts'
import { Icon, Status, formats, skills, stages, titles } from './Map'
import s from './Tools.module.css'

export function Classroom({ api }: { api: Api }) {
  const [rows, setRows] = useState<SchoolRow[]>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [selected, setSelected] = useState<string>()
  const selectedButton = useRef<HTMLButtonElement | null>(null)
  const back = useRef<HTMLButtonElement>(null)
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
  useEffect(() => {
    if (selected) back.current?.focus()
    else selectedButton.current?.focus()
  }, [selected])
  if (failed)
    return (
      <div className={s.empty} role="alert">
        Sınıf yüklenemedi.{' '}
        <button type="button" onClick={() => setRetry(retry + 1)}>
          Tekrar dene
        </button>
      </div>
    )
  if (!rows) return <p className={s.empty}>Sınıf yükleniyor…</p>
  if (!rows.length) return <p className={s.empty}>Henüz öğrenci yok</p>
  const row = rows.find((r) => r.profile.id === selected) ?? rows[0]
  return (
    <div className={s.classroom} data-detail={!!selected}>
      <nav aria-label="Öğrenciler">
        <h2>Öğrenciler</h2>
        {rows.map(({ profile, history }, index) => (
          <button
            type="button"
            key={profile.id}
            aria-pressed={row.profile.id === profile.id}
            onClick={(e) => {
              selectedButton.current = e.currentTarget
              setSelected(profile.id)
            }}
          >
            <span>
              {profile.alias} {profile.sample && <small>Örnek</small>}
            </span>
            <small>
              #{index + 1} · {history.length} deneme
            </small>
          </button>
        ))}
      </nav>
      <div className={s.detail}>
        <button type="button" className={s.back} ref={back} onClick={() => setSelected(undefined)}>
          ← Öğrenciler
        </button>
        <RecordView key={row.profile.id} row={row} api={api} />
      </div>
    </div>
  )
}

function RecordView({ row, api }: { row: SchoolRow; api: Api }) {
  const [skill, setSkill] = useState<Skill>(() => row.history.at(-1)?.question.skill ?? 'discount')
  const progress = row.progress[skill]
  const attempts = row.history.filter((a) => a.question.skill === skill).reverse()
  return (
    <>
      <h2>
        {row.profile.alias} {row.profile.sample && <small>Örnek</small>}
      </h2>
      <div className={s.actions}>
        {(row.availableSkills ?? skills).map((key) => (
          <button key={key} type="button" aria-pressed={skill === key} onClick={() => setSkill(key)}>
            <Icon name={key} />
            {titles[key]}
          </button>
        ))}
      </div>
      <div className={s.evidence}>
        <div>
          <Status state={progress.state} />
          <h3>Son denemeler</h3>
          {!attempts.length && <p>Bu derste henüz deneme yok.</p>}
          {attempts.map(({ question, correct, assisted, independent }, i) => (
            <div className={s.line} key={question.id + '-' + i}>
              <span>
                {formats[question.format]}
                <small>
                  {stages[question.stage]} ·{' '}
                  {assisted ? 'İpucu aldı' : independent ? 'Bağımsız' : 'Alıştırma'}
                </small>
              </span>
              <span className={correct ? s.correct : s.mistake}>{correct ? 'Doğru' : 'Yanlış'}</span>
            </div>
          ))}
        </div>
        <aside>
          <h3>Sonraki adım</h3>
          <p>
            {stages[progress.next]} · {formats[progress.format]}
          </p>
          <Explanation key={skill} api={api} id={row.profile.id} skill={skill} />
        </aside>
      </div>
    </>
  )
}

function Explanation({ api, id, skill }: { api: Api; id: string; skill: Skill }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  async function explain() {
    setBusy(true)
    setFailed(false)
    try {
      setText(await api.explain(id, skill))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div aria-live="polite">
      {text ? (
        <p>{text}</p>
      ) : (
        <button type="button" className={s.primary} onClick={explain} disabled={busy}>
          {busy ? 'Hazırlanıyor…' : failed ? 'Tekrar dene' : 'Öneri al'}
        </button>
      )}
    </div>
  )
}
