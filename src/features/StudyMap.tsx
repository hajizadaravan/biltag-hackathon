import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { Study } from '../shared/study'
import s from './StudyMap.module.css'

type Props = {
  study: Study
  paths: Study[]
  onSelect: (index: number, study: Study) => void
  disabled: boolean
}

const colors = ['#66dbea', '#ef8eca', '#c096f0', '#f5b586', '#829eee', '#86d7c3']
const initialView = { x: 0, y: 0, scale: 1 }

// Settle each small tree once. History and selection never change its geometry.
function layout(study: Study) {
  const points = study.topics.map(({ parent }, index) => ({
    x: Math.cos(index * 2.4) * Math.sqrt(index),
    y: Math.sin(index * 2.4) * Math.sqrt(index),
    parent,
    branch: 0,
  }))
  let branch = 0
  for (const point of points) {
    if (point.parent !== null) {
      point.branch = point.parent === 0 ? branch++ : points[point.parent].branch
    }
  }
  for (let step = 0; step < 120; step++) {
    for (const [i, point] of points.entries()) {
      for (let j = 0; j < i; j++) {
        const other = points[j]
        const dx = point.x - other.x
        const dy = point.y - other.y
        const distance = Math.max(0.01, Math.hypot(dx, dy))
        const attraction = point.parent === j ? (distance - 1) * 0.14 : 0
        const force = (0.075 / distance - attraction) / distance
        point.x += dx * force
        point.y += dy * force
        other.x -= dx * force
        other.y -= dy * force
      }
    }
  }
  const xs = points.map(p => p.x)
  const ys = points.map(p => p.y)
  const left = Math.min(...xs)
  const top = Math.min(...ys)
  const width = Math.max(...xs) - left
  const height = Math.max(...ys) - top
  return points.map(p => ({
    ...p,
    x: width ? (p.x - left) / width : 0.5,
    y: height ? (p.y - top) / height : 0.5,
  }))
}

function cluster(paths: Study[], width: number, height: number) {
  const columns = Math.min(paths.length, Math.max(1, Math.round(Math.sqrt(paths.length * width / height))))
  const rows = Math.ceil(paths.length / columns)
  const cellWidth = width / columns
  const cellHeight = height / rows
  const insetX = Math.min(64, cellWidth * 0.2)
  const insetY = Math.min(56, cellHeight * 0.2)
  const heading = paths.length > 1 ? Math.min(36, cellHeight * 0.24) : 0

  // The server sorts by last edit. Keep each goal in place when a topic is opened.
  return [...paths].sort((a, b) => a.id.localeCompare(b.id)).flatMap((path, order) => {
    const remaining = paths.length - Math.floor(order / columns) * columns
    const offset = Math.max(0, columns - remaining) / 2
    const left = (order % columns + offset) * cellWidth
    const top = Math.floor(order / columns) * cellHeight
    const points = layout(path).map(point => ({
      ...point,
      x: left + insetX + (order % 2 ? 1 - point.x : point.x) * (cellWidth - 2 * insetX),
      y: top + heading + insetY + point.y * (cellHeight - 2 * insetY - heading),
    }))
    return points.map(({ x, y, branch, parent }, index) => {
      const topic = path.topics[index]
      const attempts = topic.turns.filter(t => t.kind === 'submit')
      const learned = attempts.some(t => t.accepted)
      const status = learned ? 'Öğrenildi' : attempts.length ? 'Tekrar dene' : 'Başlanmadı'
      const tint = colors[(paths.length === 1 ? branch : order) % colors.length]
      const color = learned ? 'var(--success)' : attempts.length ? 'var(--caution)' : tint
      return {
        x, y, index, path, status, color, learned,
        id: path.id + ':' + index,
        parent: parent === null ? undefined : points[parent],
        title: topic.title,
        heading: heading && parent === null ? {
          left: left + cellWidth / 2, top: top + heading / 2, maxWidth: cellWidth - 16,
        } : undefined,
        name: [path.goal, topic.title, status].join(' · '),
      }
    })
  })
}

// Reserve space around each dot, then favour the selected topic and goal names.
function placeLabels(nodes: ReturnType<typeof cluster>, current: string, scale: number) {
  const dense = nodes.length > 16 * scale ** 2
  const visible = nodes.filter(node => !dense || node.id === current)
  const boxes = nodes.map(node => ({ x: node.x * scale, y: node.y * scale, radius: 10 }))
  const labels = new Map<string, 'above' | 'below'>()
  const priority = (id: string, root: boolean) => id === current ? 2 : Number(root)
  visible.sort((a, b) => priority(b.id, !b.parent) - priority(a.id, !a.parent))
  for (const node of visible) {
    const x = node.x * scale
    const radius = Math.min(58, node.title.length * 3.8) + 3
    for (const side of ['below', 'above'] as const) {
      const y = node.y * scale + (side === 'below' ? 24 : -24)
      const overlaps = boxes.some(box => Math.abs(box.y - y) < 20 && Math.abs(box.x - x) < box.radius + radius)
      if (!overlaps) {
        labels.set(node.id, side)
        boxes.push({ x, y, radius })
        break
      }
    }
  }
  return labels
}

export function StudyMap({ study, paths, onSelect, disabled }: Props) {
  const canvas = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 540, height: 540 })
  const [view, setView] = useState(initialView)
  const [query, setQuery] = useState('')
  const drag = useRef<{ startX: number; startY: number; id: number } | null>(null)
  const nodes = useMemo(() => cluster(paths, size.width, size.height), [paths, size])
  const selected = study.id + ':' + study.current
  const labels = useMemo(() => placeLabels(nodes, selected, view.scale), [nodes, selected, view.scale])
  const term = query.trim().toLocaleLowerCase('tr-TR')
  const results = term ? nodes.filter(node =>
    (node.title + ' ' + node.path.goal).toLocaleLowerCase('tr-TR').includes(term),
  ) : []

  useEffect(() => {
    if (!canvas.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setSize({ width, height })
    })
    observer.observe(canvas.current)
    return () => observer.disconnect()
  }, [])

  function center(x: number, y: number) {
    setView(old => ({
      x: (size.width / 2 - x) * old.scale,
      y: (size.height / 2 - y) * old.scale,
      scale: old.scale,
    }))
  }

  function zoom(factor: number) {
    setView(old => {
      const scale = Math.min(6, Math.max(0.6, old.scale * factor))
      return { x: old.x * scale / old.scale, y: old.y * scale / old.scale, scale }
    })
  }

  function choose(node: typeof nodes[number]) {
    if (disabled) return
    if (term) center(node.x, node.y)
    setQuery('')
    onSelect(node.index, node.path)
  }

  return (
    <nav className={s.map} aria-label="Bilgi haritası">
      <div className={s.top}>
        <strong>Bilgi haritası</strong>
        <span aria-live="polite"><b>{nodes.filter(node => node.learned).length} / {nodes.length}</b> öğrenildi</span>
      </div>
      <div className={s.search}>
        <input
          type="search"
          aria-label="Konu ara"
          placeholder="Konu ara"
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Escape') setQuery('')
            if (event.key === 'Enter' && results.length) choose(results[0])
          }}
        />
        {term && (
          <ul aria-label="Arama sonuçları">
            {!results.length && <li role="status">Konu bulunamadı.</li>}
            {results.map(node => (
              <li key={node.id}>
                <button disabled={disabled} onClick={() => choose(node)}>
                  {node.title}<span>{node.path.goal}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div
        ref={canvas}
        className={s.canvas}
        style={{ touchAction: view.scale > 1 ? 'none' : 'pan-y' }}
        role="group"
        aria-label="Konular"
        onPointerDown={event => {
          if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { startX: event.clientX - view.x, startY: event.clientY - view.y, id: event.pointerId }
        }}
        onPointerMove={event => {
          if (drag.current?.id !== event.pointerId) return
          const x = event.clientX - drag.current.startX
          const y = event.clientY - drag.current.startY
          setView({ x, y, scale: view.scale })
        }}
        onLostPointerCapture={() => { drag.current = null }}
      >
        <div className={s.plane} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}>
          <svg aria-hidden="true" width="100%" height="100%">
            {nodes.map(node => node.parent && (
              <line key={node.id} x1={node.parent.x} y1={node.parent.y} x2={node.x} y2={node.y}
                stroke={node.color} strokeOpacity={node.learned ? 0.85 : 0.47}
                strokeWidth={node.learned ? 1.8 : 1} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          {nodes.map(node => node.heading && (
            <span
              key={node.path.id}
              className={s.goal}
              style={{
                ...node.heading, transform: `translate(-50%, -50%) scale(${1 / view.scale})`,
              }}
            >{node.path.goal}</span>
          ))}
          {nodes.map(node => {
            const current = node.id === selected
            return (
              <button
                key={node.id}
                disabled={disabled}
                aria-current={current ? 'step' : undefined}
                aria-label={node.name}
                title={node.name}
                className={s.node}
                data-root={!node.parent}
                data-dense={nodes.length > 16}
                data-learned={node.learned}
                style={{
                  left: node.x, top: node.y, '--tone': node.color,
                  transform: `translate(-50%, -50%) scale(${1 / view.scale})`,
                } as CSSProperties}
                onFocus={event => {
                  if (event.currentTarget.matches(':focus-visible')) center(node.x, node.y)
                }}
                onClick={() => choose(node)}
              >
                <i aria-hidden="true">{node.learned && '✓'}</i>
                <span className={s.label} data-side={labels.get(node.id) ?? 'hidden'}>
                  {node.title}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div className={s.controls}>
        <button aria-label="Uzaklaştır" disabled={view.scale <= 0.6} onClick={() => zoom(1 / 1.3)}>−</button>
        <button aria-label="Haritayı ortala" title="Haritayı ortala" onClick={() => setView(initialView)}>
          {Math.round(view.scale * 100)}%
        </button>
        <button aria-label="Yakınlaştır" disabled={view.scale >= 6} onClick={() => zoom(1.3)}>+</button>
      </div>
    </nav>
  )
}
