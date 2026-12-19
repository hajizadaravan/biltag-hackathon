// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen, act } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { Api, Hint, Snapshot } from '../shared/contracts'
import { Shop } from './Shop'
import { Mentor } from './Mentor'

afterEach(() => {
  cleanup()
  localStorage.clear()
})
const sample = (id: string) =>
  ({
    profile: { id },
    current: { id: 'a', skill: 'discount', stage: 'practice', input: { percent: 25, sale: 180 } },
  }) as Snapshot

it('calculates the receipt live and keeps each shop private to its profile', () => {
  const answer = vi.fn()
  const view = (id: string) => <Shop snapshot={sample(id)} onAnswer={answer} />
  const { rerender } = render(view('1'))
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  type('Mağaza adı', 'Ada Market')
  type('Ürün adı', 'Çanta')
  type('İlk fiyat (TL)', '240')
  type('İndirim (%)', '25')
  expect(screen.getByRole('status').textContent).toContain('180 TL')
  fireEvent.click(screen.getByText('Kontrol et'))
  expect(answer).toHaveBeenCalledWith(240)
  rerender(view('2'))
  expect(screen.queryByDisplayValue('Ada Market')).toBeNull()
  rerender(view('1'))
  expect(screen.getByDisplayValue('Ada Market')).toBeTruthy()
})

it('drops stale hints even when two profiles have the same question ID', async () => {
  let resolve!: (hint: Hint) => void
  const pending = new Promise<Hint>((r) => {
    resolve = r
  })
  const api = { hint: () => pending } as unknown as Api
  const { rerender } = render(<Mentor api={api} snapshot={sample('1')} />)
  fireEvent.click(screen.getByText('İpucu'))
  rerender(<Mentor api={api} snapshot={sample('2')} />)
  await act(async () => resolve({ questionId: 'a', text: 'Eski ipucu', source: 'ready' }))
  expect(screen.queryByText('Eski ipucu')).toBeNull()
})

it('keeps the shop editable when the browser cannot save a draft', () => {
  const save = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new Error('quota')
  })
  try {
    render(<Shop snapshot={sample('1')} onAnswer={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Mağaza adı'), { target: { value: 'Ada Market' } })
    expect(screen.getByRole('alert').textContent).toContain('kaydedilemedi')
    expect(screen.getByDisplayValue('Ada Market')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Ürün adı'), { target: { value: 'Çanta' } })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(localStorage.getItem('esit:1:discount')).toContain('Ada Market')
  } finally {
    save.mockRestore()
  }
})
