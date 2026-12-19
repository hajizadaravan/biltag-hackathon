import React from 'react'
import type { Skill, Snapshot, State } from '../shared/contracts'
import s from './Workspace.module.css'

const icons = {
  discount: 'M6 18L18 6M5 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  python: 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  circuit: 'M14 2L4 14h7l-1 8 10-12h-7z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  sidebar: 'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1M9 4v16',
  evidence: 'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1M15 4v16',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  school: 'M2 8l10-5 10 5-10 5zM6 10v7q6 5 12 0v-7M22 8v8',
  exit: 'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5',
  close: 'M6 6l12 12M18 6 6 18',
  send: 'M12 20V4m-7 7 7-7 7 7',
  next: 'M5 12h14M13 6l6 6-6 6',
  hint: 'M9 18h6m-5 3h4M9 15C9 13 6 13 6 8a6 6 0 0 1 12 0c0 5-3 5-3 7z',
  settings: 'M3 8h4m4 0h10M3 16h10m4 0h4M7 6h4v4H7zM13 14h4v4h-4z',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  mark: 'M3 8l18-4M3 14l18-4M3 20l18-4',
}
export function Icon({ name, size = 15 }: { name: keyof typeof icons; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'mark' ? 3 : 1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  )
}
export const skills: Skill[] = ['discount', 'python', 'circuit']
export const titles = { discount: 'Yüzdeler', python: 'Python', circuit: 'Elektrik devreleri' }
export const subjects = { discount: 'Matematik', python: 'Kodlama', circuit: 'Fen bilimleri' }
export const formats = {
  text: 'Metin',
  plain: 'Sade metin',
  visual: 'Görsel',
  code: 'Kod',
  lab: 'Deney',
}
export const stages = { probe: 'İlk deneme', check: 'Yeni soru', practice: 'Uygulama' }
export const states = {
  new: 'Henüz denenmedi',
  retry: 'Tekrar dene',
  mixed: 'Biçime göre değişti',
  practice: 'Birlikte çalışalım',
  mastered: 'Kendi başına çözdü',
}
export function Status({ state, compact = false }: { state: State; compact?: boolean }) {
  return (
    <span className={s.status} data-state={state} title={states[state]}>
      <b aria-hidden="true" />
      <span className={compact ? s.sr : undefined}>{states[state]}</span>
    </span>
  )
}
type MapProps = {
  snapshot: Snapshot
  onSelect: (skill: Skill) => void
  intro: boolean
}

export function Map({ snapshot, onSelect, intro }: MapProps) {
  const active = snapshot.current.skill
  const [cursor, setCursor] = React.useState(active)
  const nodes = React.useRef<Array<HTMLButtonElement | null>>([])

  function move(event: React.KeyboardEvent, index: number) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    nodes.current[index + step]?.focus()
  }

  return (
    <section className={s.path} aria-label="Öğrenme yolu">
      <div className={s.row}>
        <h2>Öğrenme yolu</h2>
        <small>Ok tuşlarıyla seç, Enter ile aç</small>
      </div>
      <div className={s.graph} data-intro={intro}>
        {skills.map((skill, index) => (
          <div key={skill} className={s.step}>
            {index > 0 && (
              <svg className={s.edge} aria-hidden="true">
                <line x1="0" x2="100%" y1="50%" y2="50%" pathLength="1" />
              </svg>
            )}
            <button
              type="button"
              ref={(node) => {
                nodes.current[index] = node
              }}
              className={s.node}
              data-node={skill}
              aria-label={titles[skill] + ' ' + states[snapshot.progress[skill].state]}
              title={states[snapshot.progress[skill].state]}
              aria-pressed={active === skill}
              tabIndex={cursor === skill ? 0 : -1}
              onFocus={() => setCursor(skill)}
              onKeyDown={(event) => move(event, index)}
              onClick={() => onSelect(skill)}
            >
              <Status state={snapshot.progress[skill].state} compact />
              <span>
                {titles[skill]}
                <small aria-hidden="true">{subjects[skill]}</small>
              </span>
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
