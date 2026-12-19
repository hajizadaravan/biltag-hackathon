import { fixture } from '../shared/fixture'

export default function Page() {
  const { input } = fixture.current
  return (
    <main>
      <h1>EŞİT · Yüzdeler</h1>
      {'percent' in input && (
        <p>
          Etiket bedeli üzerinden %{input.percent} indirim uygulanan bir çanta için kasada
          {' '}{input.sale} TL tahsil edilmiştir. İndirimden önceki fiyat kaç TL’dir?
        </p>
      )}
    </main>
  )
}
