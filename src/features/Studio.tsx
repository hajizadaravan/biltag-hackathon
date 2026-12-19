'use client'

import { useEffect, useRef, useState } from 'react'
import { api } from '../client/api'
import type { ModelSource, Profile, SourceId } from '../shared/contracts'
import type { Study, StudyAction } from '../shared/study'
import { StudyMap } from './StudyMap'
import s from './Studio.module.css'

const names = { api: 'API', claude: 'Claude', codex: 'Codex' }
function defaultSource(list: ModelSource[]) {
  return (
    list.find((a) => a.id === 'codex' && a.ready)?.id ??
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
  const [drawer, setDrawer] = useState(false)
  const lastReply = useRef<HTMLDivElement>(null)
  const path = paths.find((p) => p.id === active)
  const topic = path?.topics[path.current]
  const lesson = topic?.lesson
  const key = 'esit.studio.' + profile?.id
  const draftKey = key + (path ? '.' + path.id + '.' + path.current : '.goal')
  const ready = sources.some((item) => item.ready && item.id === source)
  const blocked = Boolean(busy) || !ready || !draft.trim()

  function openPath(p: Study | undefined, owner = key) {
    setActive(p?.id ?? '')
    save(owner + '.last', p?.id ?? '')
    setDraft(read(owner + (p ? '.' + p.id + '.' + p.current : '.goal')))
    setError('')
    setDrawer(false)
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
      preferred === 'api' || preferred === 'claude' || preferred === 'codex'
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
  function send(kind: 'create' | 'ask' | 'submit' | 'select', index = 0) {
    if (!profile || busy) return
    const cached = kind === 'select' && path?.topics[index]?.lesson
    if (!cached && (!source || !ready)) {
      setError('Önce kullanılabilir bir model seç.')
      return
    }
    const selected = source ?? path?.source
    if (!selected) return
    const base = { profile: profile.id, source: selected }
    const existing = {
      ...base,
      id: path?.id ?? '',
      version: path?.version ?? 0,
    }
    const action: StudyAction =
      kind === 'create'
        ? { ...base, action: kind, goal: draft.trim() }
        : kind === 'select'
          ? { ...existing, action: kind, index }
          : { ...existing, action: kind, text: draft.trim() }
    void run(
      kind === 'create'
        ? 'Yol haritan ve ilk ders hazırlanıyor…'
        : kind === 'select'
          ? 'Ders açılıyor…'
          : 'Yanıt hazırlanıyor…',
      async () => {
        const updated: Study = await request(action)
        if (kind !== 'select') save(draftKey, '')
        setPaths((old) => [updated, ...old.filter((i) => i.id !== updated.id)])
        openPath(updated)
        if (kind === 'ask' || kind === 'submit')
          requestAnimationFrame(() =>
            lastReply.current?.scrollIntoView({ block: 'center' }),
          )
        else window.scrollTo({ top: 0 })
      },
    )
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
          <a href="/practice">Yüzdeler alıştırmaları</a>
        </section>
      </main>
    )

  const composer = (
    <div className={s.compose}>
      <textarea
        aria-label={path ? 'Çalışman veya sorun' : 'Öğrenme hedefi'}
        value={draft}
        disabled={!!busy}
        rows={path ? 4 : 3}
        maxLength={path ? 8000 : 500}
        placeholder={
          path
            ? 'Nasıl yaptığını anlat veya takıldığın yeri sor…'
            : 'Örneğin, Blender’da ilk ürün görselimi hazırlamak istiyorum.'
        }
        onChange={(e) => {
          setDraft(e.target.value)
          setStorageWarning(!save(draftKey, e.target.value))
        }}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !blocked) {
            e.preventDefault()
            send(path ? 'ask' : 'create')
          }
        }}
      />
      <div>
        {path && (
          <button disabled={blocked} onClick={() => send('ask')}>
            Soru sor
          </button>
        )}
        <button
          className={s.primary}
          disabled={blocked}
          onClick={() => send(path ? 'submit' : 'create')}
        >
          {path ? 'Çalışmamı değerlendir' : 'Yolumu oluştur'}
        </button>
      </div>
    </div>
  )
  return (
    <div className={s.studio}>
      <aside className={drawer ? s.open : ''}>
        <b className={s.brand}>EŞİT</b>
        <button
          className={s.new}
          disabled={!!busy}
          onClick={() => openPath(undefined)}
        >
          ＋ Yeni hedef
        </button>
        <h2>Çalışmalarım</h2>
        {paths.map((p) => (
          <button
            key={p.id}
            disabled={!!busy}
            aria-current={p.id === active ? 'page' : undefined}
            onClick={() => openPath(p)}
          >
            {p.goal}
            <small>{p.topics[p.current].title}</small>
          </button>
        ))}
        <a href="/practice">Yüzdeler alıştırmaları</a>
        <button
          disabled={!!busy}
          onClick={() => {
            save(profileKey, '')
            setProfile(undefined)
            setPaths([])
            setDraft('')
            setDrawer(false)
            setError('')
          }}
        >
          {profile.alias} · Profil değiştir
        </button>
      </aside>
      <div className={s.body}>
        <header>
          <button
            className={s.menu}
            aria-expanded={drawer}
            onClick={() => setDrawer(!drawer)}
          >
            Çalışmalarım
          </button>
          <span>{profile.alias}</span>
          <select
            aria-label="Model kaynağı"
            value={source ?? ''}
            disabled={!!busy}
            onChange={(e) => {
              setSource(e.target.value as SourceId)
              save(key + '.source', e.target.value)
              setError('')
            }}
          >
            {!source && <option value="">Model seç</option>}
            {sources.map((a) => (
              <option key={a.id} disabled={!a.ready} value={a.id}>
                {names[a.id]}
                {!a.ready ? ' · ' + a.reason : ''}
              </option>
            ))}
          </select>
          <button
            disabled={!!busy}
            onClick={() =>
              run('Modeller kontrol ediliyor…', async () => {
                const list = await api.sources()
                setSources(list)
                if (!source) setSource(defaultSource(list))
              })
            }
          >
            Yenile
          </button>
        </header>
        {!ready && (
          <p className={s.notice}>
            Model bağlantısı yok. Claude Code veya Codex oturumu açıp yenile ya
            da sunucuda API ayarla.
          </p>
        )}
        {path && topic && lesson ? (
          <div className={s.grid}>
            <main key={path.id + ':' + path.current}>
              <div className={s.line}>
                {path.goal} <a href="#harita">Harita</a>
              </div>
              <h1>{topic.title}</h1>
              <small>Ders · {names[lesson.source]}</small>
              <p>{lesson.explanation}</p>
              <h2>Örnek</h2>
              <p>{lesson.example}</p>
              <section className={s.task}>
                <h2>Şimdi sen dene</h2>
                <p>{lesson.task}</p>
              </section>
              {topic.turns.map((t, i) => (
                <div
                  key={i}
                  ref={i === topic.turns.length - 1 ? lastReply : null}
                  className={s.turn}
                >
                  <small>{t.kind === 'ask' ? 'Sorun' : 'Çalışman'}</small>
                  <p>{t.text}</p>
                  <strong>
                    {names[t.source]} ·{' '}
                    {t.kind === 'ask'
                      ? 'Yanıt'
                      : t.accepted
                        ? 'Metin yeterli'
                        : 'Geri bildirim'}
                  </strong>
                  <p>{t.reply}</p>
                </div>
              ))}
              {composer}
              {message}
              <small>
                Gönderince hedefin, haritan ve bu konudaki son altı konuşman{' '}
                {source ? names[source] : 'seçtiğin model'} ile paylaşılır. Yeni
                derste önceki konunun son mesajı da paylaşılır. Model ekranını
                göremez.
              </small>
            </main>
            <div id="harita" className={s.map}>
              <StudyMap
                study={path}
                disabled={!!busy}
                onSelect={(i) => send('select', i)}
              />
            </div>
          </div>
        ) : (
          <main className={s.home}>
            <h1>Ne öğrenmek istiyorsun?</h1>
            <p>
              Hedefini ve şu an neler yapabildiğini yaz. Konuları haritada gör,
              istediğin yerden başla.
            </p>
            {composer}
            {message}
            <small>
              Hedefin seçtiğin modele gönderilir. Çalışmaların bu bilgisayarda
              saklanır.
            </small>
          </main>
        )}
      </div>
    </div>
  )
}
