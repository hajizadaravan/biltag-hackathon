// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import Page from '../app/practice/page'

vi.mock('../client/api', async () => {
  const { fixtureApi } = await import('../shared/fixture')
  return { api: fixtureApi }
})

afterEach(cleanup)

it('opens the workspace and offers a plain question after a wrong answer', async () => {
  render(<Page />)
  fireEvent.click(await screen.findByRole('button', { name: /Deniz/ }))
  await screen.findByRole('heading', { name: /%25 indirim.*180 TL/ })
  fireEvent.change(screen.getByLabelText('Yanıtın (TL)'), { target: { value: '225' } })
  fireEvent.click(screen.getByText('Cevabı gönder'))
  await screen.findByRole('heading', { name: /%20 düştü.*160 TL/ })
  expect(screen.queryByDisplayValue('225')).toBeNull()
})
