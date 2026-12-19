// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { Study, Turn } from '../shared/study'
import { StudyMap } from './StudyMap'

afterEach(cleanup)

const work: Turn = { kind: 'submit', text: 'G + X', reply: 'Evet', source: 'codex', accepted: true }
const study: Study = {
  id: 's', version: 1, goal: 'Blender', source: 'codex', current: 1,
  topics: [
    { title: 'Sahne', parent: null, turns: [{ ...work, kind: 'ask' }] },
    { title: 'Taşıma', parent: 0, turns: [work, { ...work, kind: 'ask' }] },
    { title: 'Işık', parent: 0, turns: [] },
    { title: 'Eksenler', parent: 1, turns: [work, { ...work, accepted: false }] },
  ],
}

it('groups the branches without changing the original selection indices', () => {
  const onSelect = vi.fn()
  render(<StudyMap study={study} onSelect={onSelect} disabled={false} />)
  const buttons = screen.getAllByRole('button')
  expect(buttons.map(button => button.textContent)).toEqual([
    'Sahne', expect.stringContaining('Taşıma'), expect.stringContaining('Eksenler'), 'Işık',
  ])
  expect(buttons[1].getAttribute('aria-current')).toBe('step')
  fireEvent.click(buttons[2])
  fireEvent.click(buttons[3])
  expect(onSelect.mock.calls).toEqual([[3], [2]])
})

it('labels only the last submitted text, never a question or external skill', () => {
  const onSelect = vi.fn()
  render(<StudyMap study={study} onSelect={onSelect} disabled />)
  expect(screen.getByText('Metin uygun bulundu').closest('button')?.textContent).toContain('Taşıma')
  expect(screen.getByText('Metni gözden geçir').closest('button')?.textContent).toContain('Eksenler')
  for (const button of screen.getAllByRole('button')) fireEvent.click(button)
  expect(onSelect).not.toHaveBeenCalled()
})
