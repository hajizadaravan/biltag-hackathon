// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Api, Attempt, Progress, SchoolRow, State } from '../shared/contracts'
import { Classroom, describe as input, order } from './Classroom'

afterEach(cleanup)
const untouched: Progress = { state: 'new', next: 'probe', format: 'code' }
function row(id: string, alias = 'Deniz', discount: State = 'new', history: Attempt[] = []): SchoolRow {
  return {
    profile: { id, alias, sample: false },
    history,
    progress: {
      discount: { state: discount, next: 'probe', format: 'visual' },
      python: untouched,
      circuit: { ...untouched, format: 'lab' },
    },
  }
}
const attempt = (id: string, format: 'text' | 'visual', correct: boolean, assisted = false): Attempt => ({
  question: { id, skill: 'discount', stage: 'probe', format, input: { percent: 25, sale: 180 } },
  correct,
  assisted,
  independent: !assisted,
})
function mount(rows: SchoolRow[], explain = vi.fn(async (id: string) => 'Öneri ' + id)) {
  const api = { classroom: async () => rows, explain } as unknown as Api
  render(<Classroom api={api} />)
  return explain
}
const bodyRows = async () => (await screen.findAllByRole('row')).slice(1)

it('handles an empty classroom', async () => {
  mount([])
  await screen.findByText('Henüz öğrenci yok')
})

it('keeps two profiles with the same alias as two rows', async () => {
  mount([row('profile-aaaa'), row('profile-bbbb')])
  const rows = await bodyRows()
  expect(rows).toHaveLength(2)
  expect(rows[0].textContent).toContain('#aaaa')
  expect(rows[1].textContent).toContain('#bbbb')
})

it('puts format-dependent results and practice first', async () => {
  mount([
    row('1', 'Ada', 'mastered'),
    row('2', 'Can', 'practice'),
    row('3', 'Ece', 'retry'),
    row('4', 'Efe', 'mixed'),
  ])
  const names = (await bodyRows()).map((r) => within(r).getByRole('rowheader').textContent)
  expect(names.map((n) => n?.slice(0, 3))).toEqual(['Efe', 'Can', 'Ece', 'Ada'])
  expect(screen.getByLabelText('Sınıf özeti').textContent).toContain('1 öğrencide sonuç soru biçimine göre değişti')
  fireEvent.click(screen.getByRole('radio', { name: /Dikkat/ }))
  expect(await bodyRows()).toHaveLength(2)
  expect(order([row('a'), row('b', 'Ece', 'mixed')])[0].profile.id).toBe('b')
})

it('opens the attempts behind a cell and returns focus on Escape', async () => {
  mount([
    row('1', 'Efe', 'mixed', [attempt('q1', 'text', false), attempt('q2', 'visual', true)]),
  ])
  const cell = await screen.findByRole('button', { name: /Efe · Yüzdeler · Biçime göre değişti · 2 deneme/ })
  fireEvent.click(cell)
  const panel = screen.getByRole('dialog')
  const items = within(panel).getAllByRole('listitem')
  expect(items).toHaveLength(2)
  expect(items[0].textContent).toContain('Metin')
  expect(items[0].textContent).toContain('%25 · 180 TL')
  expect(items[0].textContent).toContain('Yanlış')
  expect(items[1].textContent).toContain('Görsel')
  expect(items[1].textContent).toContain('Doğru')
  expect(panel.textContent).toContain('Görsel: doğru. Metin: yanlış.')
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(cell)
})

it('moves across cells with the arrow keys', async () => {
  mount([row('1', 'Ada'), row('2', 'Can')])
  const first = await screen.findByRole('button', { name: /Ada · Yüzdeler/ })
  first.focus()
  fireEvent.keyDown(first, { key: 'ArrowRight' })
  expect(document.activeElement).toBe(screen.getByRole('button', { name: /Ada · Python/ }))
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
  expect(document.activeElement).toBe(screen.getByRole('button', { name: /Can · Python/ }))
})

it('shows the advice text and keeps advice per student', async () => {
  const explain = mount([row('a'), row('b')])
  fireEvent.click(await screen.findByRole('button', { name: /#a · Yüzdeler/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Öneri al' }))
  await screen.findByText('Öneri a')
  fireEvent.click(screen.getByRole('button', { name: /#b · Yüzdeler/ }))
  expect(screen.queryByText('Öneri a')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Öneri al' }))
  await screen.findByText('Öneri b')
  expect(explain).toHaveBeenLastCalledWith('b', 'discount')
})

it('offers a retry when advice fails', async () => {
  mount([row('a')], vi.fn(async () => Promise.reject(new Error('down'))))
  fireEvent.click(await screen.findByRole('button', { name: /Deniz · Yüzdeler/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Öneri al' }))
  await screen.findByText('Öneri alınamadı. Biraz sonra tekrar dene.')
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Tekrar dene' }).disabled).toBe(false)
})

it('formats every input kind', () => {
  expect(input({ percent: 40, sale: 180 })).toBe('%40 · 180 TL')
  expect(input({ wiring: 'parallel', removed: 'A' })).toBe('Paralel · A lambası çıkarıldı')
  expect(input({ cases: [{ percent: 25, sale: 180 }, { percent: 40, sale: 180 }] })).toBe(
    '%25 · 180 TL / %40 · 180 TL',
  )
})

it('traps focus in the phone sheet and gives it back on close', async () => {
  const width = window.innerWidth
  window.innerWidth = 390
  try {
    mount([row('1', 'Efe', 'mixed', [attempt('q1', 'text', false)]), row('2', 'Can')])
    const cell = await screen.findByRole('button', { name: /Efe · Yüzdeler/ })
    fireEvent.click(cell)
    const sheet = screen.getByRole('dialog')
    expect(sheet.getAttribute('aria-modal')).toBe('true')
    const close = within(sheet).getByRole('button', { name: 'Kanıtları kapat' })
    expect(document.activeElement).toBe(close)
    const focusable = within(sheet).getAllByRole('button').filter((b) => b.tabIndex >= 0)
    const last = focusable.at(-1)!
    expect(last).not.toBe(close)
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(close)
    expect(screen.getByRole('grid', { hidden: true }).closest('[inert]')).toBeTruthy()
    fireEvent.click(close)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(cell)
    expect(document.querySelector('[inert]')).toBeNull()
  } finally {
    window.innerWidth = width
  }
})

it('keeps the wide evidence panel non-modal', async () => {
  mount([row('1', 'Efe', 'mixed')])
  fireEvent.click(await screen.findByRole('button', { name: /Efe · Yüzdeler/ }))
  expect(screen.getByRole('dialog').getAttribute('aria-modal')).toBeNull()
  expect(document.querySelector('[inert]')).toBeNull()
})

it('marks every state in the legend', async () => {
  mount([row('1', 'Efe', 'retry'), row('2', 'Can', 'practice')])
  const legend = await screen.findByLabelText('Durumlar')
  const marks = [...legend.querySelectorAll('[data-state]')].map((el) => el.getAttribute('data-state'))
  expect(marks).toEqual(['new', 'retry', 'mixed', 'practice', 'mastered'])
  expect(legend.textContent).toContain('Tekrar dene')
  expect(legend.textContent).toContain('Birlikte çalışalım')
})
