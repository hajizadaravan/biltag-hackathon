import type { Format, Pair, Skill, Snapshot } from '../shared/contracts'
import { original } from '../domain/discount'

export function classifyDiscount(pair: Pair, answer: number) {
  if (answer === original(pair)) return 'none'
  const { sale, percent } = pair
  const scaled = answer * 100
  if (scaled === sale * (100 + percent)) return 'added'
  // At 50% both operations give the same value.
  if (percent === 50) return 'other'
  if (scaled === sale * (100 - percent)) return 'discounted'
  if (scaled === sale * percent) return 'portion'
  return 'other'
}

export function readyHint({ current, history }: Snapshot, lastAnswer?: number): string {
  const last = history.findLast(a => a.question.skill === current.skill)
  if (last && !last.correct && lastAnswer !== undefined && 'percent' in last.question.input) {
    switch (classifyDiscount(last.question.input, lastAnswer)) {
      case 'added': return 'İndirim hangi fiyat üzerinden yapıldı?'
      case 'discounted': return 'Ödediğin tutara tekrar indirim uygularsan ilk fiyata yaklaşır mısın?'
      case 'portion': return 'Soruda indirim tutarı mı, ürünün ilk fiyatı mı isteniyor?'
    }
  }
  return 'Ödenen tutar ilk fiyatın yüzde kaçına karşılık geliyor?'
}

export function explainStep({ current, history }: Snapshot): string {
  const last = history.findLast(a => a.question.skill === current.skill)
  if (!last) return 'İlk soruyla nereden başlayacağını belirleyelim.'
  if (current.stage === 'practice') return 'Mağazada indirimi değiştir ve ödenen tutarın nasıl değiştiğini incele.'
  if (last.assisted) return 'İpucu kullandın. Yeni bir soruda kendi başına deneyebilirsin.'
  if (current.stage === 'check') return 'Şimdi öğrendiğini farklı sayılarla, ipucu almadan dene.'
  if (current.format === 'plain') return 'İlk denemeden sonra aynı konuyu daha sade bir metinle deneyelim.'
  if (current.format === 'visual') return 'İki farklı anlatımda sonuçlar değişti. Şimdi diyagramla deneyelim.'
  return 'Aynı konuyu yeni bir örnekle deneyelim.'
}

const labels: Record<Format, string> = {
  text: 'Metin', plain: 'Sade', visual: 'Görsel', code: 'Kod', lab: 'Devre',
}

export function explainSkill(snapshot: Snapshot, skill: Skill): string {
  const attempts = snapshot.history.filter(a => a.question.skill === skill)
  if (!attempts.length) return 'Henüz denenmedi.'
  const independent = attempts.filter(a => a.independent && !a.assisted && a.question.stage !== 'practice')
  const probes = independent.filter(a => a.question.stage === 'probe')
  const formats = new Set(probes.map(a => a.question.format))
  const score = (items: typeof attempts) => items.filter(a => a.correct).length + '/' + items.length
  const lines = Array.from(formats, format =>
    labels[format] + ' ' + score(probes.filter(a => a.question.format === format)))
  const checks = independent.filter(a => a.question.stage === 'check')
  if (checks.length) lines.push('Bağımsız kontrol ' + score(checks))
  lines.push('İpuçlu ' + attempts.filter(a => a.assisted).length)
  lines.push('Alıştırma ' + attempts.filter(a => a.question.stage === 'practice').length)
  const { state, next } = snapshot.progress[skill]
  let recommendation = 'Yeni bir örneği yardımsız çözmesini isteyin.'
  if (state === 'mastered') recommendation = 'Son bağımsız kontrol doğru. Sonraki konuya geçebilir.'
  else if (next === 'practice') recommendation = 'Birlikte adım adım alıştırma yapın.'
  else if (state === 'mixed' && skill === 'discount') {
    recommendation = 'Sayılar da değişti. Önce sade bir soru sorun: %20 indirimden sonra 144 TL ödedin. İlk fiyat neydi? Ardından metinle karşılaştırın: Etiket bedeline %20 indirim uygulanan bir ürün için 176 TL tahsil edilmiştir. İndirim öncesi bedel nedir?'
  }
  return lines.join(' · ') + '. ' + recommendation
}
