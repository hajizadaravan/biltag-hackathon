'use client'

import { useEffect, useRef, useState } from 'react'
import { api } from '../client/api'
import type { ModelSource, Profile, SourceId } from '../shared/contracts'
import type { Study, StudyAction } from '../shared/study'
import { StudyMap } from './StudyMap'
import s from './Studio.module.css'

const names = {
  api: 'API', claude: 'Claude Code', codex: 'Codex', free: 'OpenRouter · Ücretsiz', starter: 'Hazır ders',
}
function defaultSource(list: ModelSource[]) {
  return (
    list.find((a) => a.id === 'codex' && a.ready)?.id ??
    list.find((a) => a.id === 'free' && a.ready)?.id ??
    list.find((a) => a.ready)?.id
  )
}
const profileKey = 'esit.studio.profile'
function read(key: string) {
  try {
    return localStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}
function save(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
  } catch {
    return false
  }
  return true
}
async function request(action: StudyAction) {
  const response = await fetch('/api/study', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(action),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'İşlem tamamlanamadı.')
  return data
}

export function Studio() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [profile, setProfile] = useState<Profile>()
  const [alias, setAlias] = useState('')
  const [sources, setSources] = useState<ModelSource[]>([])
  const [source, setSource] = useState<SourceId>()
  const [paths, setPaths] = useState<Study[]>([])
  const [active, setActive] = useState('')
  const [busy, setBusy] = useState('Açılıyor…')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState('')
  const [storageWarning, setStorageWarning] = useState(false)
  const [confidence, setConfidence] = useState(50)
  const [note, setNote] = useState('')
  const [practice, setPractice] = useState(false)
  const lastReply = useRef<HTMLDivElement>(null)
  const path = paths.find((p) => p.id === active)
  const topic = path?.topics[path.current]
  const lesson = topic?.lesson
  const key = 'esit.studio.' + profile?.id
  const draftKey = key + (path ? '.' + path.id + '.' + path.current : '.goal')
  const ready = sources.some((item) => item.ready && item.id === source)
  const blocked = Boolean(busy) || (!lesson?.choices && !ready) || !draft.trim()

  function openPath(p: Study | undefined, owner = key) {
    setActive(p?.id ?? '')
    save(owner + '.last', p?.id ?? '')
    const saved = read(owner + (p ? '.' + p.id + '.' + p.current : '.goal'))
    setDraft(saved)
    setError('')
    setNote('')
    setConfidence(50)
    setPractice(Boolean(saved || p?.topics[p.current].turns.some(t => t.kind === 'submit')))
  }
  async function run(label: string, job: () => Promise<void>) {
    setBusy(label)
    setError('')
    try {
      await job()
    } catch (e) {
      setError(
        e instanceof Error &&
          !(e instanceof TypeError || e instanceof SyntaxError) &&
          !('status' in e)
          ? e.message
          : 'Bağlantıyı kontrol edip tekrar dene.',
      )
    } finally {
      setBusy('')
    }
  }
  async function enter(p: Profile, available = sources) {
    const owner = 'esit.studio.' + p.id
    const items: Study[] = await request({ action: 'list', profile: p.id })
    const previous = read(owner + '.source')
    const preferred = previous || items[0]?.source
    setSource((old) =>
      preferred === 'free' || preferred === 'api' || preferred === 'claude' || preferred === 'codex'
        ? preferred
        : (defaultSource(available) ?? old),
    )
    setProfile(p)
    save(profileKey, p.id)
    setPaths(items)
    openPath(
      items.find((i) => i.id === read(owner + '.last')) ??
        (read(owner + '.goal') ? undefined : items[0]),
      owner,
    )
  }
  useEffect(() => {
    let current = true
    void run('Açılıyor…', async () => {
      const list = await api.profiles()
      if (!current) return
      setProfiles(list)
      const saved = list.find((p) => p.id === read(profileKey))
      if (saved) await enter(saved, [])
    })
    void api
      .sources()
      .then((list) => {
        if (!current) return
        setSources(list)
        setSource((old) => old ?? defaultSource(list))
      })
      .catch(() => {})
    return () => {
      current = false
    }
  }, [])
  function send(kind: 'create' | 'submit' | 'select' | 'starter', index = 0, target = path) {
    if (!profile || busy) return
    const cached = (kind === 'select' && target?.topics[index]?.lesson) ||
      (kind === 'submit' && lesson?.choices)
    if (kind !== 'starter' && !cached && (!source || !ready)) {
      setError('Önce kullanılabilir bir model seç.')
      return
    }
    let action: StudyAction
    if (kind === 'starter') {
      action = { action: kind, profile: profile.id }
    } else if (kind === 'create') {
      if (!source || !draft.trim()) return
      action = { action: kind, profile: profile.id, source, goal: draft.trim() }
    } else {
      if (!target) return
      const base = {
        profile: profile.id, id: target.id, version: target.version,
        source: target.source === 'starter' ? 'starter' as const : source ?? target.source,
      }
      action = kind === 'select'
        ? { ...base, action: kind, index }
        : { ...base, action: kind, text: draft.trim(), ...(lesson?.choices ? { confidence, note: note.trim() } : {}) }
    }
    const label = kind === 'create' ? 'Harita ve ilk ders hazırlanıyor…'
      : kind === 'submit' ? 'Yanıt kontrol ediliyor…' : 'Ders açılıyor…'
    void run(label, async () => {
      const updated: Study = await request(action)
      if (kind === 'submit' || kind === 'create') save(draftKey, '')
      setPaths((old) => [updated, ...old.filter((item) => item.id !== updated.id)])
      openPath(updated)
      if (kind === 'submit') setPractice(true)
      requestAnimationFrame(() => {
        if (kind === 'submit') lastReply.current?.scrollIntoView({ block: 'nearest' })
        else if (window.matchMedia?.('(max-width: 800px)').matches)
          document.getElementById('ders')?.scrollIntoView()
        else window.scrollTo({ top: 0 })
      })
    })
  }
  const message = (
    <>
      {busy && (
        <div role="status" className={s.loading}>
          {busy}
        </div>
      )}
      {error && (
        <div role="alert" className={s.error}>
          {error} <button onClick={() => location.reload()}>Yenile</button>
        </div>
      )}
      {storageWarning && <p>Bu tarayıcıda taslak kaydedilemiyor.</p>}
    </>
  )
  if (!profile)
    return (
      <main className={s.entry}>
        <section>
          <b className={s.brand}>EŞİT</b>
          <h1>Çalışma alanını aç</h1>
          <p>
            Bu cihazdaki profillerden biriyle devam et veya kendine bir ad seç.
          </p>
          {profiles.map((p) => (
            <button
              className={s.person}
              key={p.id}
              disabled={!!busy}
              onClick={() => run('Yükleniyor…', () => enter(p))}
            >
              {p.alias}
            </button>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!alias.trim() || busy) return
              void run('Profil açılıyor…', async () => {
                const { profile: p } = await api.create(alias.trim())
                setProfiles((old) => [...old, p])
                setAlias('')
                await enter(p)
              })
            }}
          >
            <input
              aria-label="Takma ad"
              maxLength={32}
              placeholder="Takma adın"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
            />
            <button className={s.primary} disabled={!alias.trim() || !!busy}>
              Profil oluştur
            </button>
          </form>
          {message}
        </section>
      </main>
    )

  const last = topic?.turns.findLast((turn) => turn.kind === 'submit')
  const starter = paths.find((item) => item.topics[0].lesson?.source === 'starter')
  const next = path?.topics.findIndex((item, index) =>
    index !== path.current && !item.turns.some((turn) => turn.kind === 'submit' && turn.accepted))
  function changeDraft(value: string) {
    setDraft(value)
    setStorageWarning(!save(draftKey, value))
  }
  const composer = (
    <form className={s.compose} onSubmit={(event) => {
      event.preventDefault()
      if (!blocked) send(path ? 'submit' : 'create')
    }}>
      {lesson?.choices ? (
        <fieldset disabled={!!busy}>
          <legend>{lesson.task}</legend>
          {[...lesson.choices, 'Bilmiyorum'].map((choice) => (
            <label key={choice} className={draft === choice ? s.chosen : ''}>
              <input type="radio" name="answer" value={choice} checked={draft === choice}
                onChange={() => changeDraft(choice)} />
              {choice}
            </label>
          ))}
        </fieldset>
      ) : (
        <>
          {lesson && <p>{lesson.task}</p>}
          <textarea aria-label={path ? 'Yanıtın' : 'Öğrenme hedefi'}
            value={draft} disabled={!!busy} rows={3} maxLength={path ? 8000 : 500}
            placeholder={path ? 'Yanıtını yaz…' : 'Örneğin, gitarla ilk şarkımı çalmak istiyorum.'}
            onChange={(event) => changeDraft(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }} />
        </>
      )}
      {lesson?.choices && (
        <>
          <label className={s.confidence}>
            Eminlik
            <input type="range" min={0} max={100} value={confidence} disabled={!!busy}
              onChange={(event) => setConfidence(Number(event.target.value))} />
            <span>{confidence}%</span>
          </label>
          <textarea aria-label="Çözüm notun" placeholder="Nasıl düşündün? (isteğe bağlı)"
            rows={2} maxLength={1000} value={note} disabled={!!busy}
            onChange={(event) => setNote(event.target.value)} />
        </>
      )}
      <div className={s.actions}>
        <button className={s.primary} disabled={blocked}>
          {path ? 'Yanıtı kontrol et' : 'Yolumu oluştur'}
        </button>
      </div>
    </form>
  )

  return (
    <div className={s.studio}>
      <header className={s.top}>
        <b className={s.brand}>EŞİT</b>
        <button disabled={!!busy} onClick={() => openPath(undefined)}>＋ Yeni hedef</button>
        <details className={s.settings}>
          <summary>Model bağlantıları</summary>
          <section>
            <p>Codex veya Claude Code için bu cihazda kendi hesabınla oturum açıp Yenile’ye bas.</p>
            <p>Ücretsiz model için sunucuda <code>OPENROUTER_API_KEY</code> ayarlanır. Kullanım kotası ortaktır.</p>
            <a href="https://openrouter.ai/settings/keys" target="_blank" rel="noreferrer">OpenRouter anahtarı al ↗</a>
            <p>Hedefin ve ders bağlamın seçtiğin modele gönderilir. Hazır ders bu cihazda çalışır.</p>
          </section>
        </details>
        <select aria-label="Model kaynağı" value={source ?? ''} disabled={!!busy}
          onChange={(event) => {
            setSource(event.target.value as SourceId)
            save(key + '.source', event.target.value)
            setError('')
          }}>
          {!source && <option value="">Model seç</option>}
          {sources.map((item) => (
            <option key={item.id} disabled={!item.ready} value={item.id}>
              {names[item.id]}{!item.ready ? ' · ' + item.reason : ''}
            </option>
          ))}
        </select>
        <button disabled={!!busy} onClick={() => run('Modeller kontrol ediliyor…', async () => {
          const list = await api.sources()
          setSources(list)
          if (!source || !list.some(item => item.id === source && item.ready)) setSource(defaultSource(list))
        })}>Yenile</button>
        <button className={s.profile} title="Profil değiştir" disabled={!!busy}
          onClick={() => {
            save(profileKey, '')
            setProfile(undefined)
            setSource(defaultSource(sources))
            setPaths([])
            setDraft('')
            setError('')
            setAlias('')
          }}>{profile.alias} · Çıkış</button>
      </header>
      {!ready && !lesson?.choices && (
        <div className={s.notice}>Yeni dersler için bir model bağla. Hazır yüzde dersine ücretsiz başlayabilirsin.</div>
      )}
      {path && topic && lesson ? (
        <div className={s.grid}>
          <div id="harita" className={s.map}>
            <StudyMap study={path} paths={paths} disabled={!!busy}
              onSelect={(index, item) => send('select', index, item)} />
          </div>
          <main id="ders" className={s.reader} key={path.id + ':' + path.current}>
            <div className={s.line}>
              <span>{path.goal}</span>
              <a href="#harita">Harita</a>
            </div>
            <h1>{topic.title}</h1>
            <div className={s.tabs}>
              <button aria-pressed={!practice} onClick={() => setPractice(false)}>Öğren</button>
              <button aria-pressed={practice} onClick={() => setPractice(true)}>Pratik</button>
              <small>{names[lesson.source]}</small>
            </div>
            {message}
            {!practice ? (
              <article>
                <p>{lesson.explanation}</p>
                <div className={s.example}>
                  <strong>Örnek</strong>
                  <p>{lesson.example}</p>
                </div>
                <button className={s.primary} onClick={() => setPractice(true)}>Pratiğe geç →</button>
              </article>
            ) : (
              <>
                {last && (
                  <div ref={lastReply} role="status" className={last.accepted ? s.correct : s.retry}>
                    <strong>{last.accepted ? 'Doğru · Konu tamamlandı' : 'Bir örnekle inceleyelim'}</strong>
                    <p>{last.reply}</p>
                    {last.example && <p><b>Örnek</b> · {last.example}</p>}
                    {!last.accepted && <strong>Aynı soruyu tekrar dene</strong>}
                  </div>
                )}
                {last?.accepted ? (
                  <>
                    <p>{lesson.task}</p>
                    <p className={s.answer}>✓ {last.text}</p>
                    {next !== undefined && next >= 0
                      ? <button disabled={!!busy} className={s.primary} onClick={() => send('select', next)}>Sonraki konu →</button>
                      : <p>Bu hedefteki tüm konuları tamamladın.</p>}
                  </>
                ) : composer}
                {topic.turns.length > 0 && (
                  <details className={s.history}>
                    <summary>Çalışma geçmişi ({topic.turns.length})</summary>
                    {topic.turns.map((turn, i) => (
                      <div key={i}>
                        <b>{turn.text}</b>
                        {turn.confidence !== undefined && <small> · Eminlik %{turn.confidence}</small>}
                        {turn.note && <p>{turn.note}</p>}
                        <p>{turn.reply}</p>
                        {turn.example && <p>{turn.example}</p>}
                      </div>
                    ))}
                  </details>
                )}
              </>
            )}
          </main>
        </div>
      ) : (
        <main className={s.home}>
          <h1>Ne öğrenmek istiyorsun?</h1>
          <p>Hedefini yaz, bilgi haritandan bir konu seç ve öğrendiklerini dene.</p>
          {composer}
          {message}
          {!starter && <button className={s.starter} disabled={!!busy}
            onClick={() => send('starter')}>
            <span>Günlük hayatta yüzdeler</span>
            <small>10 konu · Model gerektirmez →</small>
          </button>}
          {paths.length > 0 && <h2>Çalışmalarım</h2>}
          {paths.map((item) => (
            <button className={s.person} key={item.id} disabled={!!busy} onClick={() => openPath(item)}>
              {item.goal} <small>{item.topics[item.current].title}</small>
            </button>
          ))}
        </main>
      )}
    </div>
  )
}
