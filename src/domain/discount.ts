import type { Pair } from '../shared/contracts'

export function original({ percent, sale }: Pair): number {
  if (!Number.isInteger(percent) || percent < 1 || percent > 90 ||
      !Number.isInteger(sale) || sale < 1 || sale > 10000) {
    throw new RangeError('İndirim %1–90, son fiyat 1–10000 TL arasında tam sayı olmalı.')
  }
  const price = sale * 100 / (100 - percent)
  if (!Number.isInteger(price)) throw new RangeError('İlk fiyat tam TL olmalı.')
  return price
}
