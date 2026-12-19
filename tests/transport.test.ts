import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api } from '../src/client/api'
import { openStore } from '../src/server/store'
import { fixture } from '../src/shared/fixture'

const session = vi.hoisted(() => ({
  sources: vi.fn(), useSource: vi.fn(), profiles: vi.fn(), classroom: vi.fn(), hint: vi.fn(), suggest: vi.fn(), explain: vi.fn(),
  select: vi.fn(), submit: vi.fn(), open: vi.fn(), create: vi.fn(),
}))
vi.mock('../src/server/session', () => ({ makeApi: () => session }))
vi.mock('../src/server/store', () => ({ openStore: vi.fn() }))

let POST: typeof import('../src/app/api/session/route').POST
beforeEach(async () => {
  vi.resetModules()
  vi.clearAllMocks()
  POST = (await import('../src/app/api/session/route')).POST
})

const origin = 'http://localhost:3000'
function send(body: string, from = origin, type = 'application/json') {
  return POST(new Request(origin + '/api/session', {
    method: 'POST', headers: { origin: from, 'content-type': type }, body,
  }))
}

afterEach(() => vi.unstubAllGlobals())

it('rejects malformed envelopes and foreign writes before opening SQLite', async () => {
  for (const body of [
    '{', 'null', '{}', '{"action":"toString","args":[]}', '{"action":"constructor","args":[]}',
    '{"action":"create","args":"x"}', '{"action":"select","args":["id"]}',
    '{"action":"create","args":["Ada",1]}', '{"action":"profiles","args":[],"extra":1}',
  ]) {
    expect((await send(body)).status).toBe(400)
  }
  const create = JSON.stringify({ action: 'create', args: ['Ada'] })
  expect((await send(create, 'https://foreign.example')).status).toBe(403)
  expect((await send(create, origin, 'text/plain')).status).toBe(415)
  expect(openStore).not.toHaveBeenCalled()
})

function connect() {
  vi.stubGlobal('fetch', (path: string, init: RequestInit) => {
    expect(path).toBe('/api/session')
    expect(init.method).toBe('POST')
    expect(new Headers(init.headers).get('content-type')).toBe('application/json')
    return POST(new Request(origin + path, init))
  })
}

it('omits an undefined pair and preserves custom pairs and attempt IDs', async () => {
  connect()
  session.select.mockResolvedValue(fixture)
  session.submit.mockResolvedValue(fixture)
  const pair = { percent: 20, sale: 160 }
  await expect(api.select('p', 'python', undefined)).resolves.toEqual(fixture)
  expect(session.select).toHaveBeenCalledWith('p', 'python')
  await api.select('p', 'discount', pair)
  expect(session.select).toHaveBeenCalledWith('p', 'discount', pair)
  await api.submit('p', 'q', 'try', [240, 300])
  expect(session.submit).toHaveBeenCalledWith('p', 'q', 'try', [240, 300])
  expect(openStore).toHaveBeenCalledTimes(1)
})

it.each([400, 404, 409])('preserves status %i for workspace recovery', async status => {
  connect()
  session.open.mockRejectedValueOnce({ status })
  await expect(api.open('p')).rejects.toMatchObject({ status })
})

it('keeps unexpected server errors private', async () => {
  session.create.mockRejectedValueOnce(new Error('private database path'))
  const response = await send(JSON.stringify({ action: 'create', args: ['Ada'] }))
  expect(response.status).toBe(500)
  expect(await response.text()).not.toContain('private')
})

it('keeps profile access and model discovery available for self-study', async () => {
  connect()
  const { profile } = fixture
  const sources = [{ id: 'free', ready: true }]
  session.profiles.mockResolvedValue([profile])
  session.create.mockResolvedValue(fixture)
  session.sources.mockResolvedValue(sources)
  await expect(api.profiles()).resolves.toEqual([profile])
  await expect(api.create(profile.alias)).resolves.toEqual(fixture)
  await expect(api.sources()).resolves.toEqual(sources)
})

it.each(['hint', 'suggest', 'explain', 'useSource'] as const)('retires the mentor operation %s', async action => {
  const response = await send(JSON.stringify({ action, args: ['p', 'q'] }))
  expect(response.status).toBe(410)
  expect(session[action]).not.toHaveBeenCalled()
})
