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
