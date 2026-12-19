import { expect, it } from 'vitest'
import { fixture, fixtureApi } from '../src/shared/fixture'

it('opens the first problem', () => {
  expect(fixture.current.input).toEqual({ percent: 25, sale: 180 })
})

it('returns a simpler question for the sample mistake without changing the initial fixture', async () => {
  const first = await fixtureApi.create('Deniz')
  const next = await fixtureApi.submit(first.profile.id, first.current.id, 'try-1', 225)
  expect(next.current).toMatchObject({ format: 'plain', input: { percent: 20, sale: 160 } })
  expect(await fixtureApi.open(first.profile.id)).toEqual(next)
  expect(fixture.history).toEqual([])
})

it('opens each tool with its own inputs', async () => {
  const { profile } = await fixtureApi.create('Ada')
  expect((await fixtureApi.select(profile.id, 'python')).current.input).toEqual({
    cases: [{ percent: 25, sale: 180 }, { percent: 40, sale: 180 }],
  })
  expect((await fixtureApi.select(profile.id, 'circuit')).current.input).toEqual({
    wiring: 'parallel', removed: 'A',
  })
})

it('resumes the retry after switching skills without changing another profile', async () => {
  const first = await fixtureApi.create('Ada')
  const other = await fixtureApi.create('Ada')
  const retry = await fixtureApi.submit(first.profile.id, first.current.id, 'try-1', 225)
  await fixtureApi.select(first.profile.id, 'python')
  expect((await fixtureApi.select(first.profile.id, 'discount')).current).toEqual(retry.current)
  expect((await fixtureApi.select(other.profile.id, 'discount')).current).toEqual(other.current)
})
