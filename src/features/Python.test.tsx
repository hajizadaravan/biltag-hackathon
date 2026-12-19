// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { runCode } from '../client/runCode'
import { Python } from './Python'

vi.mock('../client/runCode', () => ({ runCode: vi.fn() }))
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.resetAllMocks()
})
const cases = [{percent: 25, sale: 180}, {percent: 40, sale: 180}] as const
function mount() {
  const onAnswer = vi.fn()
  render(<Python question={{id:'q', skill:'python', stage:'probe', format:'code',
    input:{cases:[...cases]}}} onAnswer={onAnswer} profileId="a" />)
  return onAnswer
}

it('submits two successful outputs as one attempt', async () => {
  vi.mocked(runCode).mockResolvedValue([240,300])
  const submit = mount()
  fireEvent.click(screen.getByRole('button', {name:'Çalıştır'}))
  await screen.findByText('300 TL')
  expect(submit).toHaveBeenCalledExactlyOnceWith([240,300])
})

it('keeps the draft and recovers after timeout', async () => {
  vi.mocked(runCode).mockRejectedValueOnce(new Error('Süre doldu')).mockResolvedValueOnce([240,300])
  const submit = mount()
  const code = screen.getByRole('textbox') as HTMLTextAreaElement
  fireEvent.change(code, {target:{value:'while True: pass'}})
  fireEvent.click(screen.getByText('Çalıştır'))
  await screen.findByText('Süre doldu')
  expect(submit).not.toHaveBeenCalled()
  expect(code.value).toBe('while True: pass')
  fireEvent.change(code, {target:{value:'def fiyat(son, indirim): return son * 100 / (100 - indirim)'}})
  fireEvent.click(screen.getByText('Çalıştır'))
  await screen.findByText('300 TL')
  expect(submit).toHaveBeenCalledOnce()
})
