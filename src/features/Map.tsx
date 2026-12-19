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
      <b aria-hidden="true">
        {{ new: '○', retry: '↻', mixed: '◐', practice: '!', mastered: '✓' }[state]}
      </b>
      <span className={compact ? s.sr : undefined}>{states[state]}</span>
    </span>
  )
}
const branches = [
  [
    [300, 259],
    [258, 217],
    [253, 153],
    [186, 135],
    [130, 169],
  ],
  [
    [300, 259],
    [341, 202],
    [351, 139],
    [418, 77],
    [450, 120],
  ],
  [
    [300, 259],
    [373, 288],
    [422, 269],
    [479, 319],
    [398, 369],
  ],
]
const stars = Array.from({ length: 480 }, (_, i) => [
  300 + 470 * Math.sin(i * 47.182) * Math.cos(i * 13.91),
  260 + 454 * Math.sin(i * 97.31) * Math.sin(i * 3.56),
])
export function Map({
  snapshot,
  onSelect,
  intro = true,
  active,
  changed,
}: {
  snapshot?: Snapshot
  onSelect: (s: Skill) => void
  intro?: boolean
  active?: Skill
  changed?: Skill
}) {
  return (
    <div className={s.sky} data-intro={intro}>
      <svg className={s.stars} aria-hidden="true" viewBox="0 0 600 520">
        {stars.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 11 === 1 ? 1.35 : 0.7} opacity={0.15 + (i % 6) / 10} />
        ))}
        <g fill="none" stroke="currentColor" strokeWidth=".65">
          {[144, 215, 285, 355].map((r) => (
            <circle
              key={r}
              cx="300"
              cy="259"
              r={r}
              opacity=".24"
              strokeDasharray={r === 215 ? '3 6' : undefined}
            />
          ))}
          <ellipse cx="300" cy="259" rx="347" ry="122" transform="rotate(-29 300 259)" opacity=".26" />
          <path
            d="M60 276l29 53 67 6 36 63 49-27M89 329l103 69M351 139l128 22 32 56M479 161l-29-41"
            opacity=".6"
          />
        </g>
        {[
          [60, 276],
          [89, 329],
          [156, 335],
          [192, 398],
          [241, 371],
          [479, 161],
          [511, 217],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="2.4" />
        ))}
        {branches.map((branch, i) => (
          <g key={i} className={s.branch} data-selected={active === skills[i]}>
            <polyline
              points={branch.join(' ')}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              pathLength="1"
            />
            {branch.map(([x, y], j) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <circle r="7" opacity=".08" />
                <circle r="3" fill="currentColor" />
                {j === 2 && <path d="M-10 0Q0 0 0-11Q0 0 10 0Q0 0 0 11Q0 0-10 0" fill="white" />}
              </g>
            ))}
          </g>
        ))}
      </svg>
      <div className={s.origin}>
        <Icon name="mark" size={24} />
      </div>
      {skills.map((skill, i) => {
        const [x, y] = branches[i][4]
        const state = snapshot?.progress[skill].state
        return (
          <button
            type="button"
            key={skill}
            className={s.node}
            data-node={skill}
            aria-pressed={active === skill}
            onClick={() => onSelect(skill)}
            style={{ left: x / 6 + '%', top: y / 5.2 + '%' }}
          >
            <span key={state} data-changed={skill === changed}>
              <Icon name={skill} size={23} />
            </span>
            <strong>{titles[skill]}</strong>
            {state ? <Status state={state} /> : <small>{subjects[skill]}</small>}
          </button>
        )
      })}
    </div>
  )
}
