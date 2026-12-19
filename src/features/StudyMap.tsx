import React from 'react'
import type { Study } from '../shared/study'
import s from './StudyMap.module.css'

type Props = { study: Study; onSelect: (index: number) => void; disabled: boolean }

export function StudyMap({ study, onSelect, disabled }: Props) {
  const children = new Map<number | null, number[]>()
  study.topics.forEach(({ parent }, index) => {
    if (!children.has(parent)) children.set(parent, [])
    children.get(parent)!.push(index)
  })

  function branch(parent: number | null): React.ReactNode {
    const group = children.get(parent)
    if (!group) return null
    return (
      <ol>
        {group.map(index => {
          const topic = study.topics[index]
          const submission = topic.turns.findLast(turn => turn.kind === 'submit')
          return (
            <li key={index}>
              <button
                type="button"
                aria-current={index === study.current ? 'step' : undefined}
                disabled={disabled}
                onClick={() => onSelect(index)}
              >
                <span className={s.marker} aria-hidden="true" />
                {topic.title}
                {submission && (
                  <small className={submission.accepted ? s.accepted : s.retry}>
                    {submission.accepted ? 'Metin uygun bulundu' : 'Metni gözden geçir'}
                  </small>
                )}
              </button>
              {branch(index)}
            </li>
          )
        })}
      </ol>
    )
  }

  return (
    <nav className={s.map} aria-label="Yol haritası">
      <header>
        <h2>Yol haritası</h2>
        <span>{study.topics.length} konu</span>
      </header>
      {branch(null)}
    </nav>
  )
}
