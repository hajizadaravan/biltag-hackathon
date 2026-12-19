import { expect, it, vi } from 'vitest'
import PracticePage from '../app/practice/page'
import { redirect } from 'next/navigation'

vi.mock('next/navigation', () => ({ redirect: vi.fn() }))

it('opens self-study for bookmarks to the old practice workspace', () => {
  PracticePage()
  expect(redirect).toHaveBeenCalledWith('/')
})
