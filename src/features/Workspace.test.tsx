// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { Api, Snapshot } from '../shared/contracts'
import { goal, Workspace } from './Workspace'
import { Map } from './Map'

afterEach(cleanup)

it('only recognizes supported goals', () => {
  expect(goal('LGS matematik')).toEqual(['discount'])
  expect(goal('PYTHON ve ELEKTRİK')).toEqual(['python', 'circuit'])
  expect(goal('astronomi')).toEqual([])
})

it('keeps a failed answer, retries once with the same ID and clears the next input', async () => {
  const progress = { state: 'new', next: 'probe', format: 'text' } as const
  const first: Snapshot = {
    profile: { id: '1', alias: 'Deniz', sample: false },
    history: [],
    current: {
      id: 'a',
      skill: 'discount',
      format: 'text',
      stage: 'probe',
      input: { percent: 25, sale: 180 },
    },
    progress: { discount: progress, python: progress, circuit: progress },
  }
  const submit = vi
    .fn()
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue({
      ...first,
      current: { ...first.current, id: 'b', format: 'plain', input: { percent: 20, sale: 160 } },
    })
  const api = {
    profiles: async () => [first.profile],
    open: async () => first,
    submit,
  } as unknown as Api
  render(<Workspace api={api} />)
  fireEvent.click(await screen.findByText('Deniz'))
  fireEvent.change(await screen.findByLabelText('Yanıtın (TL)'), { target: { value: '225' } })
  fireEvent.click(screen.getByText('Cevabı gönder'))
  await screen.findByRole('alert')
  expect(screen.getByDisplayValue('225')).toBeTruthy()
  fireEvent.click(screen.getByText('Cevabı gönder'))
  await screen.findByText(/160 TL/)
  expect(submit.mock.calls[0]).toEqual(submit.mock.calls[1])
  expect(screen.queryByDisplayValue('225')).toBeNull()
})

it('confirms a suggested path, sends only tags, then reopens on conflict', async () => {
  const progress = { state: 'new', next: 'probe', format: 'text' } as const
  const snap: Snapshot = {
    availableSkills: ['discount'],
    profile: { id: '1', alias: 'Ada', sample: false },
    history: [],
    progress: { discount: progress, python: progress, circuit: progress },
    current: {
      id: 'a',
      skill: 'discount',
      format: 'text',
      stage: 'probe',
      input: { percent: 25, sale: 180 },
    },
  }
  const suggest = vi.fn().mockResolvedValue(['discount'])
  const open = vi
    .fn()
    .mockResolvedValue({
      ...snap,
      current: { ...snap.current, id: 'b', input: { percent: 40, sale: 180 } },
    })
  const api = {
    profiles: async () => [],
    create: async () => snap,
    suggest,
    open,
    submit: async () => {
      throw { status: 409 }
    },
  } as unknown as Api
  render(<Workspace api={api} />)
  fireEvent.change(screen.getByLabelText('Takma ad'), { target: { value: 'Ada' } })
  fireEvent.click(screen.getByText('Profil oluştur'))
  const goalInput = await screen.findByRole('textbox', { name: 'Hedefin' })
  expect(screen.queryByText('Akım yolu')).toBeNull()
  expect(screen.queryByText('Değişken ve işlem')).toBeNull()
  fireEvent.change(goalInput, { target: { value: 'Ada için LGS matematik ve Python' } })
  fireEvent.click(screen.getByText('Yol öner'))
  fireEvent.click(await screen.findByText('Başla'))
  expect(suggest).toHaveBeenCalledWith(['discount'], '1')
  await screen.findByText(/%25 indirim/)
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Yanıtın (TL)')))
  fireEvent.change(screen.getByLabelText('Yanıtın (TL)'), { target: { value: '225' } })
  fireEvent.click(screen.getByText('Cevabı gönder'))
  await screen.findByText(/%40 indirim/)
  expect(open).toHaveBeenCalledWith('1')
  expect(screen.queryByDisplayValue('225')).toBeNull()
})

it('moves focus along the learning path without opening a lesson', () => {
  const progress = { state: 'new', next: 'probe', format: 'text' } as const
  const snap: Snapshot = {
    profile: { id: '1', alias: 'Ada', sample: false },
    history: [],
    progress: { discount: progress, python: progress, circuit: progress },
    current: {
      id: 'a',
      skill: 'discount',
      format: 'text',
      stage: 'probe',
      input: { percent: 25, sale: 180 },
    },
  }
  const select = vi.fn()
  const results = vi.fn()
  render(<Map snapshot={snap} onSelect={select} onResults={results} intro={false} />)
  const here = screen.getByRole('button', { name: 'Ters yüzde · Yüzdeler · Şu an buradasın' })
  const code = screen.getByRole('button', { name: 'fiyat() fonksiyonu · Python · Henüz denenmedi' })
  const lamp = screen.getByRole('button', { name: 'Lamba tahmini · Elektrik devreleri · Henüz denenmedi' })
  expect(here.getAttribute('aria-current')).toBe('step')
  expect(here.tabIndex).toBe(0)
  expect(code.tabIndex).toBe(-1)

  here.focus()
  fireEvent.keyDown(here, { key: 'ArrowRight' })
  expect(document.activeElement).toBe(code)
  fireEvent.keyDown(code, { key: 'ArrowLeft' })
  expect(document.activeElement).toBe(here)
  fireEvent.keyDown(here, { key: 'ArrowUp' })
  expect(document.activeElement).toBe(lamp)
  fireEvent.keyDown(lamp, { key: 'End' })
  const last = screen.getByRole('button', { name: 'Sonuçlar · Sonra açılır' })
  expect(document.activeElement).toBe(last)
  expect(select).not.toHaveBeenCalled()
  fireEvent.click(code)
  expect(select).toHaveBeenCalledWith('python')
  fireEvent.click(last)
  expect(results).toHaveBeenCalledOnce()
})
