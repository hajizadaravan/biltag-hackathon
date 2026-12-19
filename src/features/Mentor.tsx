import React, { useEffect, useId, useRef, useState } from 'react'
import { Icon } from './Map'
import type { Api, Hint, ModelSource, Snapshot, SourceId } from '../shared/contracts'
import s from './Workspace.module.css'
import l from './Lesson.module.css'

export const sourceNames: Record<SourceId, string> = {
  api: 'API',
  claude: 'Claude (aboneliğin)',
  codex: 'Codex (aboneliğin)',
  free: 'OpenRouter (ücretsiz)',
}
const order: SourceId[] = ['api', 'claude', 'codex']
/* Server limits: the API answers within 5 s, subscription tools within 12 s. */
export const limitFor = (source?: SourceId) => (source && source !== 'api' ? 12 : 5)

function useSeconds(since?: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (since === undefined) return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [since])
  return since === undefined ? 0 : Math.max(0, Math.floor((now - since) / 1000))
}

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
  const [since, setSince] = useState<number>()
  const [failed, setFailed] = useState(false)
  const pending = useRef(false)
  const live = useRef(true)
  const seconds = useSeconds(since)
  const limit = limitFor(snapshot.sourceId)
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])
  async function request() {
    if (pending.current) return
    pending.current = true
    setSince(Date.now())
    setFailed(false)
    try {
      const reply = await api.hint(snapshot.profile.id, snapshot.current.id)
      if (!live.current) return
      if (reply.questionId === snapshot.current.id) setHint(reply)
      else setFailed(true)
    } catch (error) {
      if (!live.current) return
      if ((error as { status?: number })?.status === 409) onConflict?.()
      else setFailed(true)
    } finally {
      pending.current = false
      if (live.current) setSince(undefined)
    }
  }
  if (hint)
    return (
      <div className={s.mentor} aria-live="polite" data-source={hint.source}>
        <small className={s.mentorLabel}>
          <Icon name="hint" />
          {hint.source === 'ready' ? 'Hazır ipucu' : 'Mentor'}
        </small>
        <p className={s.hintText}>{hint.text}</p>
        {hint.source === 'ready' && hint.reason && <small className={s.hintWhy}>{hint.reason}</small>}
      </div>
    )
  if (since !== undefined)
    return (
      <div
        className={s.mentor}
        data-waiting
        aria-live="polite"
        aria-busy="true"
        style={{ '--limit': limit + 's' } as React.CSSProperties}
      >
        <small className={s.mentorLabel}>
          <Icon name="hint" />
          <span>Mentor düşünüyor…</span>
          <span className={s.seconds} aria-hidden="true">
            {seconds} sn
          </span>
        </small>
        <small className={s.hintWhy}>
          Yanıt gelmezse en fazla {limit} sn sonra hazır bir ipucu gösterilir.
        </small>
        <span className={s.wait} aria-hidden="true" />
      </div>
    )
  return (
    <div className={s.mentor} aria-live="polite">
      <button type="button" onClick={request}>
        <Icon name="hint" />
        İpucu
      </button>
      <small>
        {failed ? 'İpucu alınamadı. Tekrar dene.' : 'İpucu alırsan bu deneme alıştırma sayılır.'}
      </small>
    </div>
  )
}

/* Mentor status bar: the source that answers hints for this profile. */
type BarProps = { api: Api; snapshot: Snapshot; onSource: (id: SourceId) => void }
export function MentorBar({ api, snapshot, onSource }: BarProps) {
  const [open, setOpen] = useState(false)
  const [sources, setSources] = useState<ModelSource[]>()
  const [loadFailed, setLoadFailed] = useState(false)
  const [saving, setSaving] = useState<SourceId>()
  const [error, setError] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const items = useRef<Array<HTMLButtonElement | null>>([])
  const want = useRef<'first' | 'last' | 'checked'>('checked')
  const live = useRef(true)
  const id = useId()
  const current = snapshot.sourceId
  const profileId = snapshot.profile.id

  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])

  useEffect(() => {
    if (!open) return
    let active = true
    setSources(undefined)
    setLoadFailed(false)
    api.sources().then(
      (list) => {
        if (active) setSources(order.map((key) => list.find((x) => x.id === key) ?? { id: key, ready: false }))
      },
      () => {
        if (active) setLoadFailed(true)
      },
    )
    return () => {
      active = false
    }
  }, [open, api])

  useEffect(() => {
    if (!open) return
    if (!sources) {
      menu.current?.focus()
      return
    }
    const index =
      want.current === 'first'
        ? 0
        : want.current === 'last'
          ? sources.length - 1
          : Math.max(0, sources.findIndex((x) => x.id === current))
    items.current[index]?.focus()
  }, [open, sources, current])

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      const root = trigger.current?.parentElement
      if (root && !root.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  function show(from: 'first' | 'last' | 'checked') {
    want.current = from
    setError('')
    setOpen(true)
  }
  function hide() {
    setOpen(false)
    trigger.current?.focus()
  }
  async function choose(source: ModelSource) {
    if (!source.ready || saving) return
    hide()
    if (source.id === current) return
    setSaving(source.id)
    setError('')
    try {
      const saved = await api.useSource(profileId, source.id)
      if (live.current) onSource(saved)
    } catch {
      if (live.current)
        setError(
          `${sourceNames[source.id]} seçilemedi.` +
            (current ? ` ${sourceNames[current]} ile devam ediliyor.` : ' Tekrar dene.'),
        )
    } finally {
      if (live.current) setSaving(undefined)
    }
  }
  function move(event: React.KeyboardEvent, index: number) {
    const count = sources?.length ?? 0
    const to: Record<string, number> = {
      ArrowDown: (index + 1) % count,
      ArrowUp: (index - 1 + count) % count,
      Home: 0,
      End: count - 1,
    }
    if (event.key in to) {
      event.preventDefault()
      items.current[to[event.key]]?.focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      hide()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  const label = current ? sourceNames[current] : 'Kaynak seç'
  return (
    <div className={l.bar}>
      <span className={l.barLabel} id={id + '-label'}>
        İpucu kaynağı
      </span>
      {error && (
        <span role="alert" className={l.barError}>
          {error}
        </span>
      )}
      <div className={l.picker}>
        <button
          ref={trigger}
          type="button"
          className={l.pill}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? id + '-menu' : undefined}
          aria-label={'Mentor kaynağı: ' + label}
          aria-busy={!!saving}
          data-saving={!!saving || undefined}
          onClick={() => (open ? hide() : show('checked'))}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              show(event.key === 'ArrowDown' ? 'checked' : 'last')
            }
          }}
        >
          <span aria-hidden="true">{label}</span>
          <span className={l.caret} aria-hidden="true">
            ▾
          </span>
        </button>
        {open && (
          <div
            ref={menu}
            id={id + '-menu'}
            role="menu"
            tabIndex={-1}
            aria-labelledby={id + '-label'}
            aria-busy={!sources && !loadFailed}
            className={l.menu}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                hide()
              }
            }}
          >
            {!sources && !loadFailed && <p className={l.menuNote}>Kaynaklar kontrol ediliyor…</p>}
            {loadFailed && (
              <p className={l.menuNote} role="alert">
                Kaynaklar alınamadı. Menüyü kapatıp yeniden aç.
              </p>
            )}
            {sources?.map((source, index) => (
              <button
                key={source.id}
                ref={(node) => {
                  items.current[index] = node
                }}
                type="button"
                role="menuitemradio"
                tabIndex={-1}
                aria-checked={source.id === current}
                aria-disabled={!source.ready || undefined}
                aria-describedby={!source.ready ? `${id}-${source.id}-why` : undefined}
                className={l.option}
                onClick={() => void choose(source)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    void choose(source)
                  } else move(event, index)
                }}
              >
                <span className={l.dot} data-ready={source.ready} aria-hidden="true" />
                <span className={l.optionText}>
                  <span>{sourceNames[source.id]}</span>
                  {!source.ready && (
                    <small id={`${id}-${source.id}-why`}>{source.reason ?? 'Şu an kullanılamıyor.'}</small>
                  )}
                </span>
                <span className={l.check} aria-hidden="true">
                  {source.id === current ? '✓' : ''}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
