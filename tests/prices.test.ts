import { expect, it } from 'vitest'
import { original } from '../src/domain/discount'

it.each([
  [20, 160, 200],
  [25, 180, 240],
  [40, 180, 300],
  [50, 60, 120],
])('discount %i and sale %i give %i', (percent, sale, answer) => {
  expect(original({ percent, sale })).toBe(answer)
})

it('rejects fractional results', () =>
  expect(() => original({ percent: 30, sale: 100 })).toThrow())
