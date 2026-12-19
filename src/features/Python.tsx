'use client'

import { useEffect, useRef, useState } from 'react'
import type { Question } from '../shared/contracts'
import { runCode } from '../client/runCode'
import s from './Tools.module.css'

type Props = {
  question: Question
  profileId?: string
  onAnswer: (answer: [number, number]) => void
}
const starter = 'def fiyat(son, indirim):\n    # İndirimden önceki fiyatı döndür\n    return son'

export function Python(props: Props) {
  return <Editor key={JSON.stringify([props.profileId, props.question.id])} {...props} />
}

function Editor({ question, profileId, onAnswer }: Props) {
  const key = profileId && 'esit:' + profileId + ':python'
  const [code, setCode] = useState(() => (key ? (localStorage.getItem(key) ?? starter) : starter))
  const [output, setOutput] = useState<[number, number]>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const current = useRef(true)
  useEffect(() => {
    current.current = true
    return () => {
      current.current = false
    }
  }, [])
  if (!('cases' in question.input)) return null
  const { cases } = question.input
  async function run() {
    setBusy(true)
    setError('')
    setOutput(undefined)
    try {
      const result = await runCode(code, cases)
      if (!current.current) return
      if (result.length !== 2 || !result.every(Number.isFinite)) {
        throw new Error('İki işlem için de bir sayı döndür.')
      }
      setOutput(result)
      onAnswer(result)
    } catch (e) {
      if (current.current) setError(e instanceof Error ? e.message : 'Kod çalıştırılamadı.')
    } finally {
      if (current.current) setBusy(false)
    }
  }
  return (
    <section className={s.tool}>
      <small className={s.kicker}>Kod · İki giriş</small>
      <h2>Eski fiyatı hesapla</h2>
      <p>
        Son fiyatı ve indirim yüzdesini alan <code>fiyat</code> fonksiyonunu düzelt. İki ürünü de aynı
        kodla kontrol edeceğiz.
      </p>
      <div className={s.editor}>
        <div className={s.toolbar}>
          <code>fiyat.py</code>
          <button className={s.primary} type="button" onClick={run} disabled={busy || !code.trim()}>
            {busy ? 'Çalışıyor…' : 'Çalıştır'}
          </button>
        </div>
        <textarea
          aria-label="Python kodu"
          spellCheck={false}
          autoCapitalize="none"
          readOnly={busy}
          value={code}
          onChange={(e) => {
            const value = e.target.value
            setCode(value)
            setError('')
            setOutput(undefined)
            if (key) localStorage.setItem(key, value)
          }}
        />
        {error && <p role="alert">{error}</p>}
        <div aria-live="polite">
          {cases.map(({ sale, percent }, i) => (
            <div className={s.line} key={i}>
              <code>
                fiyat({sale}, {percent})
              </code>
              <span>{output ? output[i].toLocaleString('tr-TR') + ' TL' : '—'}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
