import React, { useEffect, useState } from 'react'
import type { Pair, Question, Snapshot } from '../shared/contracts'
import { Icon } from './Map'
import l from './Lesson.module.css'

/* Small typesetting helpers. Variables are italic, numbers and operators upright. */
export const V = ({ children }: { children: React.ReactNode }) => <i className={l.v}>{children}</i>
export const M = ({ children }: { children: React.ReactNode }) => (
  <span className={l.math}>{children}</span>
)
export const Frac = ({ n, d }: { n: React.ReactNode; d: React.ReactNode }) => (
  <span className={l.frac}>
    <span>{n}</span>
    <span>{d}</span>
  </span>
)
const Display = ({ children, center = false }: { children: React.ReactNode; center?: boolean }) => (
  <div className={l.display} data-center={center}>
    <M>{children}</M>
  </div>
)
const Define = ({ term, children }: { term: string; children: React.ReactNode }) => (
  <aside className={l.define}>
    <b>{term}:</b> {children}
  </aside>
)
const minus = '−'
const dot = '·'

function Discount({ question }: { question: Question }) {
  const { percent } = question.input as Pair
  if (question.stage === 'practice')
    return (
      <>
        <p>
          Kuralı şimdi kendi mağazanda kullan. Ürününe bir etiket fiyatı ver, indirimi değiştir ve
          kasadaki fiyatın nasıl değiştiğini izle. Ödenen pay küçüldükçe kasadaki fiyat da aynı
          oranda küçülür.
        </p>
        <Display>
          <V>S</V> = <V>F</V> {dot}{' '}
          <Frac
            n={
              <>
                100 {minus} <V>p</V>
              </>
            }
            d="100"
          />
        </Display>
        <Define term="Mağaza projesi">
          etiket fiyatını, indirimden sonra kasada hedef fiyat yazacak biçimde seç. Mağazanın ve
          ürünün adı sana ait; taslağın bu cihazda saklanır.
        </Define>
      </>
    )
  if (question.stage === 'check')
    return (
      <>
        <p>
          Bu soru bağımsız bir deneme. Önceki cevapların burada görünmez ve yeni bir açıklama yok.
          Yüzdenin hangi bütünden alındığını düşün, sonra hesapla.
        </p>
        <Define term="Bağımsız deneme">
          ipucu almadan verdiğin doğru cevap haritada bu adımı tamamlar. İpucu alırsan deneme
          alıştırma sayılır, sonucun yine kaydedilir.
        </Define>
      </>
    )
  if (question.format === 'visual')
    return (
      <>
        <p>
          Bu kez çubukla düşün. Çubuğun tamamı ilk fiyat{' '}
          <M>
            <V>F</V>
          </M>
          . İndirim çubuğun bir parçasını keser; kalan parça kasada ödenen son fiyattır{' '}
          <M>
            <V>S</V>
          </M>
          .
        </p>
        <Define term="Parça ve bütün">
          kalan parçanın kaç TL olduğunu biliyorsan, önce bir parçanın değerini bul. Bütün,
          parçaların hepsinin toplamıdır.
        </Define>
        <p>
          Örnek: <M>%20</M> indirimde çubuk 5 eşit parçaya bölünür, 4 parça ödenir. Kasada 400 TL
          ödendiyse
        </p>
        <Display>
          1 parça = <Frac n="400" d="4" /> = 100, &nbsp; <V>F</V> = 5 {dot} 100 = 500.
        </Display>
        <p>
          Aşağıdaki soruda indirim <M>%{percent}</M>. Çubuk kaç parçaya bölünür, kaçı ödenir? Önce
          bunu tahmin et.
        </p>
      </>
    )
  if (question.format === 'plain')
    return (
      <>
        <p>
          Son fiyata yüzdeyi geri eklemek doğal görünür, ama indirim son fiyattan değil ilk fiyattan
          hesaplanmıştı. Ters yönde giderken aynı eşitliği{' '}
          <M>
            <V>F</V>
          </M>{' '}
          için çözeriz:
        </p>
        <Display center>
          <V>S</V> = <V>F</V> {dot}{' '}
          <Frac
            n={
              <>
                100 {minus} <V>p</V>
              </>
            }
            d="100"
          />{' '}
          &nbsp;⟹&nbsp; <V>F</V> = <V>S</V> {dot}{' '}
          <Frac
            n="100"
            d={
              <>
                100 {minus} <V>p</V>
              </>
            }
          />
          .
        </Display>
        <Define term="Ters yüzde">
          son fiyat, ilk fiyatın{' '}
          <M>
            (100 {minus} <V>p</V>)
          </M>{' '}
          yüzdesidir. İlk fiyatı bulmak için son fiyatı bu paya bölersin. Yüzdeyi geri eklemek{' '}
          <b>her zaman</b> eksik kalır.
        </Define>
        <p>
          Örneğin <M>%20</M> indirimle 400 TL’ye satılan bir ceketin etiket fiyatı
        </p>
        <Display>
          <V>F</V> = 400 {dot} <Frac n="100" d="80" /> = 500.
        </Display>
        <p>
          Yüzdeyi geri ekleseydik <M>400 + 400 {dot} 0,20 = 480</M> bulurduk. Aradaki 20 TL,
          eklediğimiz yüzdenin daha küçük bir sayının yüzdesi olmasından gelir.
        </p>
      </>
    )
  return (
    <>
      <p>
        Yüzde, bir miktarı 100 eşit parçaya bölünmüş bir bütünle karşılaştırır. Bir fiyattan{' '}
        <M>
          %<V>p</V>
        </M>{' '}
        indirim yapılınca kasada ilk fiyatın{' '}
        <M>
          %(100 {minus} <V>p</V>)
        </M>{' '}
        kadarı ödenir. İlk fiyata{' '}
        <M>
          <V>F</V>
        </M>
        , son fiyata{' '}
        <M>
          <V>S</V>
        </M>{' '}
        dersek
      </p>
      <Display center>
        <V>S</V> = <V>F</V> {dot}{' '}
        <Frac
          n={
            <>
              100 {minus} <V>p</V>
            </>
          }
          d="100"
        />
        .
      </Display>
      <Define term="Yüzde">
        bir bütünün 100 parçasından kaçının alındığını söyler. Hangi bütünden alındığı{' '}
        <b>her zaman</b> önemlidir: indirim yüzdesi etiket fiyatının yüzdesidir, son fiyatın değil.
      </Define>
      <p>
        Örneğin etiket fiyatı 500 TL olan bir ceket <M>%20</M> indirimle satılıyorsa kasada ödenen
      </p>
      <Display>
        <V>S</V> = 500 {dot} <Frac n="80" d="100" /> = 400.
      </Display>
      <p>
        Fiyat 100 TL düştü; bu 100 TL, 400’ün değil 500’ün yüzde yirmisi. Aşağıda aynı ilişkiyi ters
        yönde kullanacaksın: son fiyat belli, ilk fiyat bilinmiyor.
      </p>
    </>
  )
}

function Python() {
  return (
    <>
      <p>
        Bir hesabı her ürün için elle yapmak yerine bir fonksiyona yazarsın. Fonksiyon girdileri
        alır ve bir değer döndürür; aynı kural her üründe aynı biçimde çalışır.
      </p>
      <Define term="Fonksiyon">
        adı olan, girdi alıp <code>return</code> ile sonuç veren kod parçası. Aynı fonksiyonu farklı
        girdilerle çağırarak kuralı sınarsın.
      </Define>
      <p>Örneğin indirimden sonra kasada ödenen fiyatı bulan fonksiyon:</p>
      <pre className={l.code}>
        <code>
          {
            'def kalan(etiket, indirim):\n    return etiket * (100 - indirim) / 100\n\nkalan(500, 20)  # 400.0'
          }
        </code>
      </pre>
      <p>
        Görevin bunun tersi: son fiyattan etiket fiyatına dönen <code>fiyat</code> fonksiyonunu yaz.
        İki ürünü de aynı kodla kontrol edeceğiz.
      </p>
    </>
  )
}

function Circuit() {
  return (
    <>
      <p>
        Lamba, içinden akım geçtiğinde yanar. Akımın pilden çıkıp yeniden pile dönebileceği kapalı
        bir yol gerekir. Yol bir yerde kesilirse o yoldaki her şey söner.
      </p>
      <Define term="Paralel bağlantı">
        her lambanın pile giden kendi yolu vardır. Seri bağlantıda tek yol vardır ve bütün lambalar
        bu yolu paylaşır.
      </Define>
      <p>
        Bir lambayı çıkarmak diğerinin yolunu keser mi? Cevap, kalan lambanın hâlâ kapalı bir yolu
        olup olmadığına bağlı. Önce tahmin et, sonra devrede gör.
      </p>
    </>
  )
}

export function Lesson({ question }: { question: Question }) {
  return (
    <div className={l.prose}>
      {question.skill === 'discount' ? (
        <Discount question={question} />
      ) : question.skill === 'python' ? (
        <Python />
      ) : (
        <Circuit />
      )}
    </div>
  )
}

/* Mentor status bar. Model, effort and voice are local choices until the service is connected. */
const models = ['gpt-6.1-sol', 'gpt-6.1-mini', 'yerel model']
const efforts = ['max', 'orta', 'hızlı']
const bars = Array.from({ length: 72 }, (_, i) => {
  const quiet = (i > 5 && i < 12) || (i > 30 && i < 41) || i > 62
  return quiet ? 0 : 2 + ((i * 7 + (i % 5) * 3) % 9)
})
export function MentorBar({ snapshot }: { snapshot: Snapshot }) {
  const [listening, setListening] = useState(true)
  const [model, setModel] = useState(models[0])
  const [effort, setEffort] = useState(efforts[0])
  const attempts = snapshot.history.length
  const tokens = 6.2 + attempts * 1.9 + (effort === 'max' ? 2.4 : effort === 'orta' ? 1.1 : 0)
  const cost = (tokens * 1000 * (model === 'yerel model' ? 0 : 2.05)) / 1_000_000
  return (
    <div className={l.bar}>
      <span className={l.meter} title="Mentor bağlamı · kullanılan / sınır · tahmini maliyet">
        <span className={l.sr}>Mentor bağlamı </span>
        {tokens.toFixed(1)}k / 1M · ${cost.toFixed(4)}
      </span>
      <button
        type="button"
        className={l.stop}
        data-on={listening}
        aria-pressed={listening}
        onClick={() => setListening(!listening)}
      >
        <Icon name="mic" size={14} />
        {listening ? 'Durdur' : 'Dinle'}
      </button>
      <span className={l.wave} data-on={listening} aria-hidden="true">
        <b />
        {bars.map((h, i) => (
          <i
            key={i}
            data-quiet={h === 0 || undefined}
            style={{ '--h': h, '--d': (i % 7) * 90 + 'ms' } as React.CSSProperties}
          />
        ))}
      </span>
      <label className={l.pill}>
        <span className={l.sr}>Mentor modeli</span>
        <select value={model} onChange={(e) => setModel(e.target.value)}>
          {models.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      <label className={l.pill}>
        <span className={l.sr}>Düşünme düzeyi</span>
        <select value={effort} onChange={(e) => setEffort(e.target.value)}>
          {efforts.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
    </div>
  )
}

/* Relative time that keeps itself fresh. */
export function Ago({ at }: { at?: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(timer)
  }, [])
  if (!at) return <>henüz açılmadı</>
  const s = Math.max(0, (now - at) / 1000)
  if (s < 60) return <>az önce</>
  if (s < 3600) return <>{Math.floor(s / 60)}dk önce</>
  if (s < 86400) return <>{Math.floor(s / 3600)}sa önce</>
  return <>{Math.floor(s / 86400)}g önce</>
}
export function Elapsed({ since, until = 45 }: { since: number; until?: number }) {
  const [now, setNow] = useState(() => Date.now())
  const seconds = Math.floor((now - since) / 1000)
  const done = seconds >= until
  useEffect(() => {
    if (done) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [done])
  return <>{done ? 'hazır' : seconds + 's'}</>
}
