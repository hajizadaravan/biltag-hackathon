import React, { useState } from 'react'
import type { Pair, Question } from '../shared/contracts'
import questions from '../content/questions.json'
import { formats, Icon } from './Map'
import s from './Workspace.module.css'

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
function Exercise({ question, onAnswer, mentor, onChangePair }: Props) {
  const [value, setValue] = useState('')
  const [edit, setEdit] = useState(false)
  const { percent, sale } = question.input as Pair
  const format = question.format === 'plain' || question.format === 'visual' ? question.format : 'text'
  const valid = value.trim() !== '' && Number.isSafeInteger(Number(value)) && Number(value) > 0
  return (
    <div className={s.exercise}>
      <div className={s.prompt}>
        <div className={s.row}>
          <small>
            {question.stage === 'check' ? 'Bağımsız deneme' : 'Soru'} · {formats[format]}
          </small>
          {question.stage === 'check' && onChangePair && (
            <button onClick={() => setEdit(!edit)} aria-expanded={edit}>
              <Icon name="settings" />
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
        <h2>
          {questions[format].replace('{percent}', String(percent)).replace('{sale}', String(sale))}
        </h2>
        {format === 'visual' && (
          <>
            <strong>İlk fiyat &nbsp; ? TL</strong>
            <Diagram percent={percent} sale={sale + ' TL'} />
          </>
        )}
      </div>
      {mentor}
      <form
        className={s.composer}
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) onAnswer(Number(value))
        }}
      >
        <input
          aria-label="Yanıtın (TL)"
          type="number"
          inputMode="numeric"
          min="1"
          placeholder="Yanıtını yaz…"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <small>TL</small>
        <button disabled={!valid} className={s.send} title="Kontrol et">
          <span className={s.sr}>Kontrol et</span>
          <Icon name="send" />
        </button>
      </form>
    </div>
  )
}
