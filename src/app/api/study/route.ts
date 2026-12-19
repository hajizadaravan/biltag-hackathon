import { makeStudy, StudyError } from '../../../server/study'
import { openStore } from '../../../server/store'

let study: ReturnType<typeof makeStudy> | undefined

function failure(status: number, error: string) {
  return Response.json({ error }, { status })
}

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get('origin')
  const url = new URL(request.url)
  const host = request.headers.get('host') ?? url.host
  if (origin !== null && origin !== url.protocol + '//' + host) {
    return failure(403, 'Bu adresten gelen isteğe izin verilmiyor.')
  }
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return failure(415, 'JSON biçiminde bir istek gönder.')
  }
  const limit = 64 * 1024
  if (Number(request.headers.get('content-length')) > limit) return failure(413, 'İstek çok uzun.')
  let body: unknown
  try {
    const bytes = await request.arrayBuffer()
    if (bytes.byteLength > limit) return failure(413, 'İstek çok uzun.')
    body = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return failure(400, 'İstek okunamadı.')
  }
  try {
    study ??= makeStudy(openStore())
    return Response.json(await study(body))
  } catch (error) {
    if (error instanceof StudyError) return failure(error.status, error.message)
    return failure(500, 'Çalışmaya erişilemedi. Tekrar dene.')
  }
}
