'use client'

import { useState } from 'react'
import type { Lab, Question } from '../shared/contracts'
import s from './Tools.module.css'

type Props = { question: Question; onAnswer: (lit: boolean) => void }

export function Circuit({ question, onAnswer }: Props) {
  if (!('wiring' in question.input)) return null
  return (
    <Experiment
      key={question.id}
      lab={question.input}
      practice={question.stage === 'practice'}
      onAnswer={onAnswer}
    />
  )
}

function Experiment({
  lab,
  practice,
  onAnswer,
}: {
  lab: Lab
  practice: boolean
  onAnswer: Props['onAnswer']
}) {
  const [wiring, setWiring] = useState(lab.wiring)
  const [prediction, setPrediction] = useState<boolean>()
  const revealed = prediction !== undefined
  const parallel = wiring === 'parallel'
  const other = lab.removed === 'A' ? 'B' : 'A'
  return (
    <section className={s.tool}>
      <small className={s.kicker}>Tahmin · Deney</small>
      <h2>{lab.removed} lambasını çıkarırsan ne olur?</h2>
      <p>
        {parallel ? 'Paralel' : 'Seri'} bağlı iki lamba var. {other} lambası yanmaya devam eder mi?
      </p>
      {practice && (
        <label>
          Bağlantı{' '}
          <select
            value={wiring}
            onChange={(e) => {
              setWiring(e.target.value as Lab['wiring'])
              setPrediction(undefined)
            }}
          >
            <option value="series">Seri</option>
            <option value="parallel">Paralel</option>
          </select>
        </label>
      )}
      <svg
        viewBox="0 0 480 208"
        className={s.diagram}
        role="img"
        aria-label={parallel ? 'Paralel devre' : 'Seri devre'}
      >
        <g fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M228 173H58V55H422V173H252" />
          {parallel && <path d="M58 123H422" />}
          <path stroke="var(--text)" strokeWidth="3" d="M228 153V193M252 162V184" />
          <path d="M206 157h10m-5-5v10m52-5h10" />
        </g>
        {(['A', 'B'] as const).map((lamp, i) => {
          const absent = revealed && lamp === lab.removed
          const lit = !revealed || (!absent && parallel)
          const x = parallel ? 240 : 156 + i * 168
          const y = parallel ? 55 + i * 68 : 55
          return (
            <g key={lamp} transform={`translate(${x} ${y})`} className={lit ? s.lit : s.off}>
              <circle
                r="21"
                fill="var(--panel)"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray={absent ? '4 4' : undefined}
              />
              {!absent && (
                <path d="M-14 -14L14 14M-14 14L14 -14" stroke="currentColor" strokeWidth="2" />
              )}
              <text x="-36" y="-12" fill="currentColor">
                {lamp}
              </text>
            </g>
          )
        })}
      </svg>
      {prediction === undefined ? (
        <div className={s.actions}>
          <button type="button" onClick={() => setPrediction(true)}>
            Yanar
          </button>
          <button type="button" onClick={() => setPrediction(false)}>
            Söner
          </button>
        </div>
      ) : (
        <>
          <p role="status">
            {other} lambası{' '}
            {parallel ? 'yanıyor. Akım diğer koldan geçiyor.' : 'söndü. Tek akım yolu kesildi.'}
          </p>
          {wiring === lab.wiring ? (
            <button className={s.primary} type="button" onClick={() => onAnswer(prediction)}>
              Devam et
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setWiring(lab.wiring)
                setPrediction(undefined)
              }}
            >
              Sorudaki devreye dön
            </button>
          )}
        </>
      )}
    </section>
  )
}
