import { makeApi } from '../../../server/session'
import { openStore } from '../../../server/store'
import type { Api } from '../../../shared/contracts'

let session: Api | undefined
const arities: { [K in keyof Api]: Parameters<Api[K]>['length'][] } = {
  profiles: [0], create: [1], open: [1], select: [2, 3], submit: [4],
  hint: [2], sources: [0], useSource: [2], suggest: [1, 2], classroom: [0], explain: [2],
}

function failure(status: number) {
  return Response.json({ error: 'Session request failed' }, { status })
}

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get('origin')
  const url = new URL(request.url)
  const host = request.headers.get('host') ?? url.host
  if (origin !== null && origin !== url.protocol + '//' + host) return failure(403)
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return failure(415)
  }

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Object.keys(body).length !== 2) return failure(400)
  const { action, args } = body
  if (typeof action !== 'string' || !Object.hasOwn(arities, action) || !Array.isArray(args)) {
    return failure(400)
  }
  if (['hint', 'suggest', 'explain', 'useSource'].includes(action)) return failure(410)
  const method = action as keyof Api
  const lengths: number[] = arities[method]
  if (!lengths.includes(args.length)) return failure(400)

  try {
    // Session methods validate argument values against the current learner state.
    session ??= makeApi(openStore())
    return Response.json(await Reflect.apply(session[method], session, args))
  } catch (error) {
    const status = error && typeof error === 'object' && 'status' in error ? error.status : null
    return failure(status === 400 || status === 404 || status === 409 ? status : 500)
  }
}
