// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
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
    { title: 'Işık', parent: 0, turns: [{ ...work, accepted: false }] },
    { title: 'Eksenler', parent: 1, turns: [work, { ...work, accepted: false }] },
  ],
}

it('selects the original topic and goal from the graph or a Turkish search', () => {
  const onSelect = vi.fn()
  const other = { ...study, id: 'other', goal: 'Fotoğraf' }
  render(<StudyMap study={study} paths={[study, other]} onSelect={onSelect} disabled={false} />)
  const graph = within(screen.getByRole('group', { name: 'Konular' }))
  expect(graph.getByRole('button', { name: /Blender · Taşıma/ }).getAttribute('aria-current')).toBe('step')
  fireEvent.click(graph.getByRole('button', { name: /Blender · Eksenler/ }))
  const search = screen.getByRole('searchbox')
  fireEvent.change(search, { target: { value: 'ışık' } })
  const results = within(screen.getByRole('list', { name: 'Arama sonuçları' }))
  expect(results.getAllByRole('button')).toHaveLength(2)
  fireEvent.click(results.getByRole('button', { name: /Fotoğraf/ }))
  expect(onSelect.mock.calls).toEqual([[3, study], [2, other]])
  expect(screen.queryByRole('list')).toBeNull()
})

it('marks a topic green only after a correct submission and keeps that progress on later attempts', () => {
  const onSelect = vi.fn()
  render(<StudyMap study={study} paths={[study]} onSelect={onSelect} disabled />)
  expect(screen.getByText('2 / 4')).toBeTruthy()
  const graph = within(screen.getByRole('group', { name: 'Konular' }))
  expect(graph.getByRole('button', { name: /Sahne · Başlanmadı/ })).toBeTruthy()
  expect(graph.getByRole('button', { name: /Işık · Tekrar dene/ })).toBeTruthy()
  expect(graph.getByRole('button', { name: /Eksenler · Öğrenildi/ })).toBeTruthy()
  for (const button of graph.getAllByRole('button')) fireEvent.click(button)
  expect(onSelect).not.toHaveBeenCalled()
})
