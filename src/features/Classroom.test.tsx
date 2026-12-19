// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Api, Progress, SchoolRow } from '../shared/contracts'
import { Classroom } from './Classroom'

afterEach(cleanup)
const untouched: Progress = {state:'new',next:'probe',format:'code'}
function row(id: string): SchoolRow {
  return {profile:{id,alias:'Deniz',sample:true},history:[],progress:{
    discount:{state:'mixed',next:'probe',format:'visual'}, python:untouched,
    circuit:{...untouched,format:'lab'}
  }}
}
function mount(rows: SchoolRow[]) {
  const explain = vi.fn(async (id: string) => 'Öneri ' + id)
  const api = {classroom:async () => rows, explain} as unknown as Api
  render(<Classroom api={api} />)
  return explain
}
it('handles an empty classroom', async () => {
  mount([])
  await screen.findByText('Henüz öğrenci yok')
})
it('keeps same-name students separate and resets explanations', async () => {
  const explain = mount([row('a'),row('b')])
  const students = await screen.findAllByRole('button',{name:/Deniz/})
  fireEvent.click(students[0])
  await screen.findByText('Biçime göre değişti')
  fireEvent.click(screen.getByText('Öneri al'))
  await screen.findByText('Öneri a')
  fireEvent.click(students[1])
  expect(screen.queryByText('Öneri a')).toBeNull()
  fireEvent.click(screen.getByText('Öneri al'))
  await screen.findByText('Öneri b')
  expect(explain).toHaveBeenLastCalledWith('b','discount')
})
