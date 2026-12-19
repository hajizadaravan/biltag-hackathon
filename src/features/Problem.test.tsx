// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Problem } from './Problem'

afterEach(cleanup)
const question = {
  id: 'q',
  skill: 'discount',
  stage: 'probe',
  format: 'text',
  input: { percent: 25, sale: 180 },
} as const

it('sends the typed answer from the thinking box and keeps Shift+Enter for new lines', () => {
  const answer = vi.fn()
  render(<Problem question={question} onAnswer={answer} />)
  const thought = screen.getByLabelText('Düşüncen')
  fireEvent.keyDown(thought, { key: 'Enter' })
  expect(answer).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Yanıtın (TL)'), { target: { value: '240' } })
  fireEvent.keyDown(thought, { key: 'Enter', shiftKey: true })
  expect(answer).not.toHaveBeenCalled()
  fireEvent.keyDown(thought, { key: 'Enter' })
  expect(answer).toHaveBeenCalledExactlyOnceWith(240)
})

it('records a guess and confidence without revealing the answer', () => {
  render(<Problem question={question} onAnswer={vi.fn()} />)
  expect(screen.getAllByRole('radio')).toHaveLength(4)
  expect(screen.queryByText(/240/)).toBeNull()
  fireEvent.click(screen.getByLabelText('Bilmiyorum'))
  expect((screen.getByLabelText('Bilmiyorum') as HTMLInputElement).checked).toBe(true)
  fireEvent.change(screen.getByLabelText('Güven'), { target: { value: '80' } })
  expect(screen.getByText('80%')).toBeTruthy()
})
