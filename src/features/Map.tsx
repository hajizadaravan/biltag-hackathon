import React from 'react'
import type { Skill, Snapshot, State } from '../shared/contracts'
import s from './Workspace.module.css'
import r from './Roadmap.module.css'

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
  plus: 'M12 5v14M5 12h14',
  practice: 'M4 7h11l-3-3M20 17H9l3 3M4 7v4M20 17v-4',
  plan: 'M6 3v6m0 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4m0 4v8M18 9a2 2 0 1 0 0-4 2 2 0 1 0 0 4m0 0c0 6-12 3-12 9',
  gear: 'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 2v3m0 14v3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M2 12h3m14 0h3M4.9 19.1 7 17M17 7l2.1-2.1',
  mic: 'M15 6a3 3 0 1 0-6 0v5a3 3 0 1 0 6 0zM5 11a7 7 0 0 0 14 0M12 18v3',
  pulse: 'M3 12h4l3-8 4 16 3-8h4',
  job: 'M4 6h16M4 12h10M4 18h7',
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

/* Learning path. Coordinates live in a 300 × 400 box; both sizes scale it. */
type Step = {
  id: string
  label: string
  skill?: Skill
  x: number
  y: number
  after: string[]
}
const W = 92
const H = 26
export const steps: Step[] = [
  { id: 'akim', label: 'Akım yolu', skill: 'circuit', x: 52, y: 16, after: [] },
  { id: 'oran', label: 'Oran', skill: 'discount', x: 150, y: 16, after: [] },
  { id: 'kavram', label: 'Yüzde kavramı', skill: 'discount', x: 150, y: 62, after: ['oran'] },
  { id: 'degisken', label: 'Değişken ve işlem', skill: 'python', x: 248, y: 62, after: [] },
  { id: 'seri', label: 'Seri ve paralel', skill: 'circuit', x: 52, y: 108, after: ['akim'] },
  { id: 'hesap', label: 'Yüzde hesaplama', skill: 'discount', x: 150, y: 108, after: ['kavram'] },
  { id: 'indirim', label: 'İndirim', skill: 'discount', x: 150, y: 154, after: ['hesap'] },
  { id: 'lamba', label: 'Lamba tahmini', skill: 'circuit', x: 52, y: 206, after: ['seri'] },
  { id: 'ters', label: 'Ters yüzde', skill: 'discount', x: 150, y: 206, after: ['indirim'] },
  {
    id: 'fonk',
    label: 'fiyat() fonksiyonu',
    skill: 'python',
    x: 248,
    y: 206,
    after: ['degisken', 'ters'],
  },
  { id: 'magaza', label: 'Mağaza projesi', skill: 'discount', x: 96, y: 262, after: ['ters'] },
  { id: 'test', label: 'İki girişle test', skill: 'python', x: 248, y: 262, after: ['fonk'] },
  {
    id: 'bilesik',
    label: 'Bileşik indirim',
    skill: 'discount',
    x: 150,
    y: 318,
    after: ['ters', 'magaza'],
  },
  { id: 'sonuc', label: 'Sonuçlar', x: 150, y: 378, after: ['bilesik', 'test', 'lamba'] },
]
const byId = Object.fromEntries(steps.map((step) => [step.id, step]))
/** The step a skill is working on now, given its progress. */
export function focusStep(snapshot: Snapshot, skill: Skill) {
  const { next, state } = snapshot.progress[skill]
  if (skill === 'python') return state === 'mastered' ? 'test' : 'fonk'
  if (skill === 'circuit') return 'lamba'
  if (state === 'mastered') return 'bilesik'
  return next === 'practice' ? 'magaza' : 'ters'
}
const branch: Record<Skill, string[]> = {
  discount: ['oran', 'kavram', 'hesap', 'indirim', 'ters', 'magaza', 'bilesik'],
  python: ['degisken', 'fonk', 'test'],
  circuit: ['akim', 'seri', 'lamba'],
}
export type Phase = 'past' | 'open' | 'current' | 'done' | 'later'
export function phases(snapshot: Snapshot) {
  const current = focusStep(snapshot, snapshot.current.skill)
  const result: Record<string, Phase> = {}
  for (const skill of Object.keys(branch) as Skill[]) {
    const focus = focusStep(snapshot, skill)
    const at = branch[skill].indexOf(focus)
    const mastered = snapshot.progress[skill].state === 'mastered'
    branch[skill].forEach((id, i) => {
      result[id] = i < at ? 'past' : i === at ? 'open' : 'later'
    })
    if (mastered && skill !== 'discount') result[focus] = 'done'
    if (mastered && skill === 'discount') result.ters = result.magaza = 'done'
  }
  result.sonuc = 'later'
  result[current] = 'current'
  return result
}
/** Share of the current branch behind the student, for the header ring. */
export function progressShare(snapshot: Snapshot) {
  const skill = snapshot.current.skill
  const list = branch[skill]
  const at = list.indexOf(focusStep(snapshot, skill))
  const done = snapshot.progress[skill].state === 'mastered' ? 1 : 0
  return Math.min(
    1,
    (at + done + (snapshot.history.some((a) => a.question.skill === skill) ? 0.5 : 0)) /
      list.length,
  )
}
const phaseText: Record<Phase, string> = {
  past: 'Önceki adım',
  open: 'Sırada',
  current: 'Şu an buradasın',
  done: 'Tamamlandı',
  later: 'Sonra açılır',
}
function curve(from: Step, to: Step) {
  const x1 = from.x
  const y1 = from.y + H / 2
  const x2 = to.x
  const y2 = to.y - H / 2
  const bend = Math.max(14, (y2 - y1) / 2)
  return `M${x1} ${y1}C${x1} ${y1 + bend} ${x2} ${y2 - bend} ${x2} ${y2}`
}

type RoadmapProps = {
  snapshot: Snapshot
  onSelect: (skill: Skill) => void
  onResults?: () => void
  size: 'mini' | 'full'
  intro?: boolean
  label?: string
}
export function Roadmap({
  snapshot,
  onSelect,
  onResults,
  size,
  intro = false,
  label,
}: RoadmapProps) {
  const available = snapshot.availableSkills ?? skills
  const visible = steps.filter(step => !step.skill || available.includes(step.skill))
  const phase = phases(snapshot)
  const current = focusStep(snapshot, snapshot.current.skill)
  const [cursor, setCursor] = React.useState(current)
  const nodes = React.useRef<Array<HTMLButtonElement | null>>([])
  function move(event: React.KeyboardEvent, index: number) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    const jump = { Home: 0, End: visible.length - 1 }[event.key]
    if (step === undefined && jump === undefined) return
    event.preventDefault()
    nodes.current[jump ?? index + (step ?? 0)]?.focus()
  }
  return (
    <div
      className={r.roadmap}
      data-size={size}
      data-intro={intro}
      role="group"
      aria-label={label ?? 'Öğrenme yolu'}
    >
      <svg viewBox="0 0 300 400" className={r.edges} aria-hidden="true" preserveAspectRatio="none">
        {visible.flatMap((to) =>
          to.after.map((id) => {
            const from = byId[id]
            if (!visible.includes(from)) return null
            const later = phase[to.id] === 'later'
            const cross = from.skill !== to.skill
            return (
              <path
                key={id + to.id}
                d={curve(from, to)}
                data-later={later}
                data-cross={cross}
                data-lit={phase[to.id] === 'current'}
                style={{ '--i': Math.round(to.y / 50) } as React.CSSProperties}
              />
            )
          }),
        )}
      </svg>
      {visible.map((step, index) => {
        const skillState = step.skill && snapshot.progress[step.skill].state
        const name =
          step.label +
          (step.skill ? ' · ' + titles[step.skill] : '') +
          ' · ' +
          (phase[step.id] === 'open' && skillState ? states[skillState] : phaseText[phase[step.id]])
        return (
          <button
            key={step.id}
            type="button"
            ref={(node) => {
              nodes.current[index] = node
            }}
            className={r.step}
            data-node={step.skill}
            data-step={step.id}
            data-phase={phase[step.id]}
            data-current={step.id === current || undefined}
            aria-label={name}
            aria-current={step.id === current ? 'step' : undefined}
            title={name}
            tabIndex={cursor === step.id ? 0 : -1}
            style={
              {
                left: ((step.x - W / 2) / 300) * 100 + '%',
                top: ((step.y - H / 2) / 400) * 100 + '%',
                '--i': Math.round(step.y / 50),
              } as React.CSSProperties
            }
            onFocus={() => setCursor(step.id)}
            onKeyDown={(event) => move(event, index)}
            onClick={() => (step.skill ? onSelect(step.skill) : onResults?.())}
          >
            {step.label}
          </button>
        )
      })}
    </div>
  )
}

type MapProps = {
  snapshot: Snapshot
  onSelect: (skill: Skill) => void
  onResults?: () => void
  intro: boolean
  version?: number
  children?: React.ReactNode
}
export function Map({ snapshot, onSelect, onResults, intro, version, children }: MapProps) {
  return (
    <section className={r.full} aria-labelledby="path-title">
      <div className={r.legend}>
        <small className={r.kicker}>Harita</small>
        <h2 id="path-title">Öğrenme yolu</h2>
        <p>
          Her kutu bir adım. Bir adımı seçince o derse geçersin. Ok tuşlarıyla gez, Enter ile aç.
        </p>
        <ul>
          <li data-phase="current">Şu an buradasın</li>
          <li data-phase="open">Sırada</li>
          <li data-phase="past">Önceki adım</li>
          <li data-phase="later">Sonra açılır</li>
        </ul>
        {children}
      </div>
      <Roadmap
        key={version}
        snapshot={snapshot}
        onSelect={onSelect}
        onResults={onResults}
        size="full"
        intro={intro}
      />
    </section>
  )
}
