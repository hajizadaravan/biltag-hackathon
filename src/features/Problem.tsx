import React, { useState } from 'react'
import type { Pair, Question } from '../shared/contracts'
import questions from '../content/questions.json'
import { formats, Icon } from './Map'
import s from './Workspace.module.css'
import c from './Prediction.module.css'

export function Diagram({ percent, sale }: { percent: number; sale: string }) {
  return (
    <div className={s.diagram}>
      <div>
        <span>
          Son fiyat <strong>{sale}</strong>
        </span>
        <span>İndirim %{percent}</span>
      </div>
      <div className={s.bar}>
        <span style={{ width: 100 - percent + '%' }} />
      </div>
      <small>Ödenen pay %{100 - percent}</small>
    </div>
  )
}
type Props = {
  question: Question
  onAnswer: (value: number) => void
  mentor?: React.ReactNode
  onChangePair?: (p: Pair) => void
}
export function Problem(props: Props) {
  return <Exercise key={props.question.id} {...props} />
}
/* The prediction is about size, not the method, so it does not give the calculation away. */
function choices(percent: number) {
  return [
    { id: 'less', text: 'İlk fiyat, son fiyattan küçüktür.' },
    {
      id: 'between',
      text: `İlk fiyat son fiyattan büyüktür, ama son fiyata %${percent} eklenince bulunan sayıdan küçüktür.`,
    },
    {
      id: 'more',
      text: `İlk fiyat, son fiyata %${percent} eklenince bulunan sayıdan da büyüktür.`,
    },
  ]
}
function rotate<T>(list: T[], seed: string) {
  const n = [...seed].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % list.length
  return [...list.slice(n), ...list.slice(0, n)]
}
function Exercise({ question, onAnswer, mentor, onChangePair }: Props) {
  const [value, setValue] = useState('')
  const [edit, setEdit] = useState(false)
  const [guess, setGuess] = useState('')
  const [trust, setTrust] = useState(50)
  const [thought, setThought] = useState('')
  const { percent, sale } = question.input as Pair
  const format =
    question.format === 'plain' || question.format === 'visual' ? question.format : 'text'
  const valid = value.trim() !== '' && Number.isSafeInteger(Number(value)) && Number(value) > 0
  const options = rotate(choices(percent), question.id)
  const name = 'guess-' + question.id
  const check = question.stage === 'check'
  return (
    <div className={c.card}>
      <div className={c.head}>
        <small className={c.label}>Tahmin · {check ? 'Bağımsız deneme' : formats[format]}</small>
        {check && onChangePair && (
          <button
            type="button"
            className={c.ghost}
            onClick={() => setEdit(!edit)}
            aria-expanded={edit}
          >
            <Icon name="settings" size={13} />
            Soruyu değiştir
          </button>
        )}
      </div>
      {edit && onChangePair && (
        <form
          className={s.params}
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            onChangePair({ percent: Number(data.get('percent')), sale: Number(data.get('sale')) })
          }}
        >
          <label>
            İndirim (%)
            <input name="percent" type="number" min="1" max="90" required defaultValue={percent} />
          </label>
          <label>
            Son fiyat (TL)
            <input name="sale" type="number" min="1" max="10000" required defaultValue={sale} />
          </label>
          <button className={s.primary}>Uygula</button>
        </form>
      )}
      <form
        className={c.form}
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) onAnswer(Number(value))
        }}
      >
        <h2 className={c.question}>
          {questions[format].replace('{percent}', String(percent)).replace('{sale}', String(sale))}
        </h2>
        {format === 'visual' && (
          <div className={c.visual}>
            <strong>İlk fiyat &nbsp; ? TL</strong>
            <Diagram percent={percent} sale={sale + ' TL'} />
          </div>
        )}
        <div className={c.options} role="radiogroup" aria-label="Tahminin">
          {options.map((o) => (
            <label key={o.id} className={c.option}>
              <input
                type="radio"
                name={name}
                value={o.id}
                checked={guess === o.id}
                onChange={() => setGuess(o.id)}
              />
              <span>{o.text}</span>
            </label>
          ))}
          <label className={c.option} data-unsure>
            <input
              type="radio"
              name={name}
              value="unsure"
              checked={guess === 'unsure'}
              onChange={() => setGuess('unsure')}
            />
            <span>Bilmiyorum</span>
          </label>
        </div>
        {mentor && <div className={c.mentor}>{mentor}</div>}
        <div className={c.answer}>
          <label htmlFor={'answer-' + question.id} className={c.label}>
            Yanıt
          </label>
          <input
            id={'answer-' + question.id}
            aria-label="Yanıtın (TL)"
            type="number"
            inputMode="numeric"
            min="1"
            placeholder="İlk fiyatı yaz"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <span>TL</span>
        </div>
        <div className={c.trust}>
          <label htmlFor={'trust-' + question.id} className={c.label}>
            Güven
          </label>
          <div className={c.track}>
            <input
              id={'trust-' + question.id}
              type="range"
              min="0"
              max="100"
              step="5"
              value={trust}
              aria-valuetext={'%' + trust}
              style={{ '--fill': trust + '%' } as React.CSSProperties}
              onChange={(e) => setTrust(Number(e.target.value))}
            />
            <span className={c.ticks} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </div>
          <output htmlFor={'trust-' + question.id}>{trust}%</output>
        </div>
        <div className={c.thinking}>
          <label htmlFor={'thought-' + question.id} className={c.label}>
            Düşüncen
          </label>
          <textarea
            id={'thought-' + question.id}
            rows={3}
            placeholder="Neden bu cevap? Aklına geleni yaz."
            value={thought}
            onChange={(e) => setThought(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                if (valid) e.currentTarget.form?.requestSubmit()
              }
            }}
          />
          <div className={c.foot}>
            <small className={c.keys}>↵ gönderir · ⇧↵ yeni satır</small>
            <button className={c.submit} disabled={!valid}>
              Cevabı gönder
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
