// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import Page from '../app/page'

vi.mock('../client/api', () => ({
  api: {
    profiles: async () => [{ id: 'one', alias: 'Deniz', sample: false }],
    sources: async () => [
      { id: 'codex', ready: true },
      { id: 'claude', ready: false, reason: 'Limit' },
    ],
  },
}))
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

it('keeps an arbitrary goal on provider failure and permits retry', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(
      Response.json({ error: 'Limit doldu' }, { status: 502 }),
    )
  vi.stubGlobal('fetch', request)
  render(<Page />)
  fireEvent.click(await screen.findByRole('button', { name: 'Deniz' }))
  const goal = await screen.findByLabelText('Öğrenme hedefi')
  fireEvent.change(goal, { target: { value: 'Blender' } })
  fireEvent.click(screen.getByRole('button', { name: 'Yolumu oluştur' }))
  expect((await screen.findByRole('alert')).textContent).toContain(
    'Limit doldu',
  )
  expect(screen.getByDisplayValue('Blender')).toBeTruthy()
  expect(JSON.parse(request.mock.calls[1][1].body)).toEqual({
    action: 'create',
    profile: 'one',
    source: 'codex',
    goal: 'Blender',
  })
})

it('resumes the last topic and preserves drafts separately while changing provider', async () => {
  const item = {
    id: 'a',
    goal: 'Gitar',
    version: 2,
    current: 0,
    source: 'claude',
    topics: [
      {
        title: 'Ritim',
        parent: null,
        lesson: {
          source: 'claude',
          explanation: 'Dinle',
          example: 'Vuruş',
          task: 'Say',
        },
        turns: [],
      },
    ],
  }
  const request = vi.fn().mockImplementation(async () => Response.json([item]))
  vi.stubGlobal('fetch', request)
  localStorage.setItem('esit.studio.profile', 'one')
  render(<Page />)
  await screen.findByText('Dinle')
  fireEvent.change(screen.getByLabelText('Model kaynağı'), {
    target: { value: 'codex' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Pratik' }))
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'bir iki üç' },
  })
  fireEvent.click(screen.getByText(/Yeni hedef/))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Piyano' } })
  cleanup()
  render(<Page />)
  await screen.findByDisplayValue('Piyano')
  fireEvent.click(screen.getByRole('button', { name: /Gitar/ }))
  expect(screen.getByDisplayValue('bir iki üç')).toBeTruthy()
  expect(
    (screen.getByLabelText('Model kaynağı') as HTMLSelectElement).value,
  ).toBe('codex')
})
