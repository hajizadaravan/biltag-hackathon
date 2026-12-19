import type { Api } from '../shared/contracts'

async function call<K extends keyof Api>(action: K, ...args: Parameters<Api[K]>): Promise<Awaited<ReturnType<Api[K]>>> {
  const response = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, args }),
  })
  if (!response.ok) {
    throw Object.assign(new Error('Session request failed'), { status: response.status })
  }
  return response.json()
}

export const api: Api = {
  profiles: () => call('profiles'),
  create: alias => call('create', alias),
  open: id => call('open', id),
  select: (id, skill, pair) => pair === undefined
    ? call('select', id, skill)
    : call('select', id, skill, pair),
  submit: (id, question, attempt, answer) => call('submit', id, question, attempt, answer),
  hint: (id, question) => call('hint', id, question),
  sources: () => call('sources'),
  useSource: (id, source) => call('useSource', id, source),
  suggest: (tags, id) => id === undefined ? call('suggest', tags) : call('suggest', tags, id),
  classroom: () => call('classroom'),
  explain: (id, skill) => call('explain', id, skill),
}
