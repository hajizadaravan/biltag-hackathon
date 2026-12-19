// @vitest-environment jsdom
import React, { useState } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { Api, Hint, ModelSource, Snapshot, SourceId } from '../shared/contracts'
import { Mentor, MentorBar } from './Mentor'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const snapshot = (sourceId?: SourceId) =>
  ({
    sourceId,
    profile: { id: 'p1', alias: 'Ada', sample: false },
    history: [],
    current: { id: 'q1', skill: 'discount', stage: 'probe', format: 'text', input: { percent: 25, sale: 180 } },
  }) as unknown as Snapshot

const list: ModelSource[] = [
  { id: 'api', ready: true },
  { id: 'claude', ready: false, reason: 'Giriş yapılmadı.' },
  { id: 'codex', ready: true },
]

function Bar({ api, initial = 'api' }: { api: Api; initial?: SourceId }) {
  const [snap, setSnap] = useState(() => snapshot(initial))
  return <MentorBar api={api} snapshot={snap} onSource={(id) => setSnap({ ...snap, sourceId: id })} />
}
function mountBar(useSource: Api['useSource']) {
  const sources = vi.fn(async () => list)
  const api = { sources, useSource } as unknown as Api
  render(<Bar api={api} />)
  return { sources, trigger: screen.getByRole('button', { name: /Mentor kaynağı/ }) }
}

it('lists every source and disables the ones that are not ready, with their reason', async () => {
  const useSource = vi.fn()
  const { sources, trigger } = mountBar(useSource)
  expect(trigger.textContent).toContain('API')
  fireEvent.click(trigger)
  const menu = await screen.findByRole('menu')
  const items = await within(menu).findAllByRole('menuitemradio')
  expect(sources).toHaveBeenCalledOnce()
  expect(items.map((item) => item.textContent)).toEqual([
    expect.stringContaining('API'),
    expect.stringContaining('Claude (aboneliğin)'),
    expect.stringContaining('Codex (aboneliğin)'),
  ])
  expect(items[0].getAttribute('aria-checked')).toBe('true')
  expect(items[1].getAttribute('aria-disabled')).toBe('true')
  expect(items[1].textContent).toContain('Giriş yapılmadı.')
  expect(items[2].getAttribute('aria-disabled')).toBeNull()
  fireEvent.click(items[1])
  expect(useSource).not.toHaveBeenCalled()
  expect(screen.getByRole('menu')).toBeTruthy()
})

it('saves the chosen source for the profile and shows it', async () => {
  const useSource = vi.fn(async (_: string, id: SourceId) => id)
  const { trigger } = mountBar(useSource)
  fireEvent.click(trigger)
  fireEvent.click(await screen.findByRole('menuitemradio', { name: /Codex/ }))
  await waitFor(() => expect(trigger.textContent).toContain('Codex (aboneliğin)'))
  expect(useSource).toHaveBeenCalledWith('p1', 'codex')
  expect(screen.queryByRole('menu')).toBeNull()
  expect(document.activeElement).toBe(trigger)
})

it('keeps the previous source when saving fails', async () => {
  const useSource = vi.fn(async () => {
    throw Object.assign(new Error('nope'), { status: 400 })
  })
  const { trigger } = mountBar(useSource)
  fireEvent.click(trigger)
  fireEvent.click(await screen.findByRole('menuitemradio', { name: /Codex/ }))
  expect((await screen.findByRole('alert')).textContent).toContain('API ile devam')
  expect(trigger.textContent).toContain('API')
  expect(trigger.textContent).not.toContain('Codex')
})

it('works from the keyboard and returns focus on Escape', async () => {
  const useSource = vi.fn(async (_: string, id: SourceId) => id)
  const { trigger } = mountBar(useSource)
  trigger.focus()
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  const api = await screen.findByRole('menuitemradio', { name: /API/ })
  await waitFor(() => expect(document.activeElement).toBe(api))
  fireEvent.keyDown(api, { key: 'ArrowDown' })
  const claude = screen.getByRole('menuitemradio', { name: /Claude/ })
  expect(document.activeElement).toBe(claude)
  fireEvent.keyDown(claude, { key: 'Enter' })
  expect(useSource).not.toHaveBeenCalled()
  fireEvent.keyDown(claude, { key: 'End' })
  expect(document.activeElement).toBe(screen.getByRole('menuitemradio', { name: /Codex/ }))
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
  expect(document.activeElement).toBe(api)
  fireEvent.keyDown(api, { key: 'Escape' })
  expect(screen.queryByRole('menu')).toBeNull()
  expect(document.activeElement).toBe(trigger)
  fireEvent.keyDown(trigger, { key: 'ArrowUp' })
  const codex = await screen.findByRole('menuitemradio', { name: /Codex/ })
  await waitFor(() => expect(document.activeElement).toBe(codex))
  fireEvent.keyDown(codex, { key: 'Enter' })
  await waitFor(() => expect(trigger.textContent).toContain('Codex'))
  expect(useSource).toHaveBeenCalledWith('p1', 'codex')
})

it('has no fake usage counter, effort level or voice control', () => {
  mountBar(vi.fn())
  expect(screen.queryByText(/\$\d/)).toBeNull()
  expect(screen.queryByText(/1M/)).toBeNull()
  expect(screen.queryByText('Durdur')).toBeNull()
  expect(screen.queryByLabelText('Düşünme düzeyi')).toBeNull()
})

function deferred() {
  let resolve!: (hint: Hint) => void
  const promise = new Promise<Hint>((r) => {
    resolve = r
  })
  return { promise, resolve }
}

it('shows the mentor thinking with elapsed seconds and sends one request', async () => {
  vi.useFakeTimers()
  const reply = deferred()
  const hint = vi.fn(() => reply.promise)
  render(<Mentor api={{ hint } as unknown as Api} snapshot={snapshot('claude')} />)
  const button = screen.getByRole('button', { name: /İpucu/ })
  fireEvent.click(button)
  fireEvent.click(button)
  expect(screen.getByText('Mentor düşünüyor…')).toBeTruthy()
  expect(screen.getByText('0 sn')).toBeTruthy()
  expect(screen.getByText(/en fazla 12 sn/)).toBeTruthy()
  await act(async () => vi.advanceTimersByTime(3000))
  expect(screen.getByText('3 sn')).toBeTruthy()
  expect(screen.queryByRole('button', { name: /İpucu/ })).toBeNull()
  expect(hint).toHaveBeenCalledOnce()
  expect(hint).toHaveBeenCalledWith('p1', 'q1')
  await act(async () => reply.resolve({ questionId: 'q1', text: 'Son fiyat hangi payı gösteriyor?', source: 'model' }))
  expect(screen.queryByText('Mentor düşünüyor…')).toBeNull()
  expect(screen.getByText('Mentor')).toBeTruthy()
  expect(screen.getByText('Son fiyat hangi payı gösteriyor?')).toBeTruthy()
})

it('uses the shorter API limit in the waiting note', () => {
  const hint = vi.fn(() => new Promise<Hint>(() => {}))
  render(<Mentor api={{ hint } as unknown as Api} snapshot={snapshot('api')} />)
  fireEvent.click(screen.getByRole('button', { name: /İpucu/ }))
  expect(screen.getByText(/en fazla 5 sn/)).toBeTruthy()
})

it('labels a ready hint and shows why the model was not used', async () => {
  const hint = vi.fn(async (): Promise<Hint> => ({
    questionId: 'q1',
    text: 'İndirim ilk fiyattan hesaplanır.',
    source: 'ready',
    reason: 'Yanıt süresi doldu.',
  }))
  render(<Mentor api={{ hint } as unknown as Api} snapshot={snapshot('codex')} />)
  fireEvent.click(screen.getByRole('button', { name: /İpucu/ }))
  expect(await screen.findByText('Hazır ipucu')).toBeTruthy()
  expect(screen.getByText('İndirim ilk fiyattan hesaplanır.')).toBeTruthy()
  expect(screen.getByText('Yanıt süresi doldu.')).toBeTruthy()
  expect(screen.queryByText('Mentor')).toBeNull()
})
