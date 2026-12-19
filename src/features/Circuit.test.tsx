// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Circuit } from './Circuit'

afterEach(cleanup)
it.each(['parallel','series'] as const)('waits for the prediction in %s', wiring => {
  const submit = vi.fn()
  render(<Circuit question={{id:'lamp', skill:'circuit', stage:'check', format:'lab',
    input:{wiring, removed:'A'}}} onAnswer={submit} />)
  expect(screen.queryByRole('status')).toBeNull()
  expect(screen.queryByRole('combobox')).toBeNull()
  fireEvent.click(screen.getByRole('button', {name:'Yanar'}))
  expect(screen.getByRole('status').textContent).toContain(wiring === 'parallel' ? 'B lambası yanıyor' : 'B lambası söndü')
  expect(submit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('Devam et'))
  expect(submit).toHaveBeenCalledExactlyOnceWith(true)
})
