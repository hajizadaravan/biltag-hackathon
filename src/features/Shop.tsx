import React, { useState } from 'react'
import type { Pair, Snapshot } from '../shared/contracts'
import { Diagram } from './Problem'
import { Icon } from './Map'
import s from './Workspace.module.css'

type Props = { snapshot: Snapshot; onAnswer: (value: number) => void; mentor?: React.ReactNode }
export function Shop(props: Props) {
  return <Store key={props.snapshot.profile.id} {...props} />
}
function Store({ snapshot, onAnswer, mentor }: Props) {
  const key = 'esit:' + snapshot.profile.id + ':discount'
  const { percent, sale } = snapshot.current.input as Pair
  const [warning, setWarning] = useState(false)
  const [draft, setDraft] = useState(() => {
    const empty = { name: '', item: '', price: '', discount: String(percent) }
    try {
      return { ...empty, ...JSON.parse(localStorage.getItem(key) ?? '{}') } as typeof empty
    } catch {
      return empty
    }
  })
  function update(field: keyof typeof draft, value: string) {
    const next = { ...draft, [field]: value }
    setDraft(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setWarning(false)
    } catch {
      setWarning(true)
    }
  }
  const price = Number(draft.price)
  const discount = Number(draft.discount)
  const valid =
    Number.isSafeInteger(price) &&
    price > 0 &&
    discount >= 1 &&
    discount <= 90 &&
    Number.isInteger(discount)
  const total = (price * (100 - discount)) / 100
  const ready =
    valid && discount === percent && total === sale && !!draft.name.trim() && !!draft.item.trim()
  const amount = valid ? total.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL' : '—'
  return (
    <div className={s.exercise}>
      <form
        className={s.prompt}
        onSubmit={(e) => {
          e.preventDefault()
          if (ready) onAnswer(price)
        }}
      >
        <small>Mağaza projesi</small>
        <h2>
          %{percent} indirimle {sale} TL’ye satılacak bir ürün hazırla.
        </h2>
        <div className={s.fields}>
          <label>
            Mağaza adı
            <input
              maxLength={50}
              required
              placeholder="Örn. Ada Market"
              value={draft.name}
              onChange={(e) => update('name', e.target.value)}
            />
          </label>
          <label>
            Ürün adı
            <input
              maxLength={50}
              required
              placeholder="Örn. Çanta"
              value={draft.item}
              onChange={(e) => update('item', e.target.value)}
            />
          </label>
          <label>
            İlk fiyat (TL)
            <input
              type="number"
              required
              min="1"
              inputMode="numeric"
              value={draft.price}
              onChange={(e) => update('price', e.target.value)}
            />
          </label>
          <label>
            İndirim (%)
            <input
              type="number"
              required
              min="1"
              max="90"
              inputMode="numeric"
              value={draft.discount}
              onChange={(e) => update('discount', e.target.value)}
            />
          </label>
        </div>
        <input
          className={s.slider}
          type="range"
          aria-label="İndirimi ayarla"
          min="1"
          max="90"
          value={discount}
          onChange={(e) => update('discount', e.target.value)}
        />
        <div className={s.receipt}>
          <div className={s.row}>
            <strong>{draft.name || 'Mağazam'}</strong>
            <span>{draft.item || 'Ürün'}</span>
          </div>
          <Diagram percent={Math.min(90, Math.max(0, discount))} sale={amount} />
          <div className={s.row}>
            <output>Kasada {amount}</output>
            <button disabled={!ready} className={s.primary}>
              Kontrol et <Icon name="next" />
            </button>
          </div>
        </div>
        {warning && <small role="alert">Bu cihazda taslak kaydedilemedi.</small>}
      </form>
      {mentor}
    </div>
  )
}
