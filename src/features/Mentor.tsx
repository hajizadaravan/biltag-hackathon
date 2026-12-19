import React, { useState, useEffect, useRef } from 'react'
import { Icon } from './Map'
import type { Api, Hint, Snapshot } from '../shared/contracts'
import s from './Workspace.module.css'

type Props = { api: Api; snapshot: Snapshot; onConflict?: () => void }
export function Mentor(props: Props) {
  return (
    <HintRequest
      key={JSON.stringify([props.snapshot.profile.id, props.snapshot.current.id])}
      {...props}
    />
  )
}
function HintRequest({ api, snapshot, onConflict }: Props) {
  const [hint, setHint] = useState<Hint>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])
  async function request() {
    setBusy(true)
    setFailed(false)
    try {
      const reply = await api.hint(snapshot.profile.id, snapshot.current.id)
      if (reply.questionId === snapshot.current.id) setHint(reply)
      else setFailed(true)
    } catch (error) {
      if (!live.current) return
      if ((error as { status?: number })?.status === 409) onConflict?.()
      else setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className={s.mentor} aria-live="polite">
      {hint ? (
        <>
          <small>
            <Icon name="hint" />
            {hint.source === 'ready' ? 'Hazır ipucu' : 'Mentor'}
          </small>
          {hint.text}
          {hint.source === 'ready' && hint.reason && <small>{hint.reason}</small>}
        </>
      ) : (
        <>
          <button type="button" onClick={request} disabled={busy}>
            <Icon name="hint" />
            {busy ? 'İpucu hazırlanıyor…' : 'İpucu'}
          </button>
          <small>
            {failed ? 'İpucu alınamadı. Tekrar dene.' : 'İpucu alırsan bu deneme alıştırma sayılır.'}
          </small>
        </>
      )}
    </div>
  )
}
