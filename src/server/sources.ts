import { spawn } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ModelSource, SourceId } from '../shared/contracts'

type Cli = 'claude' | 'codex'
type Endpoint = Exclude<SourceId, Cli>
class SourceError extends Error {}
const quota = 'Kullanım limiti doldu.'
const login = 'Giriş yapılmadı.'
const timeout = 'Yanıt süresi doldu.'
const unavailable = 'Model yanıt vermedi.'
const limit = 64 * 1024
// USER and LOGNAME let Claude Code find its keychain login on macOS. API keys stay out.
const passed = ['HOME', 'PATH', 'USER', 'LOGNAME', 'TMPDIR', 'NODE_ENV', 'CODEX_HOME', 'CLAUDE_CONFIG_DIR']

function childEnv(): NodeJS.ProcessEnv {
  const env: Record<string, string> = {}
  for (const key of passed) {
    const value = process.env[key]
    if (value !== undefined) env[key] = value
  }
  return env as NodeJS.ProcessEnv
}

export function reasonFor(error: unknown): string {
  if (error instanceof SourceError) return error.message
  if (error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name)) return timeout
  return unavailable
}

async function command(id: Cli, args: string[], signal: AbortSignal, input = '', schema?: object) {
  const cwd = await mkdtemp(join(tmpdir(), 'mentor-'))
  try {
    signal.throwIfAborted()
    if (schema && id === 'codex') {
      const file = join(cwd, 'response.json')
      await writeFile(file, JSON.stringify(schema), { mode: 0o600 })
      args.splice(1, 0, '--output-schema', file)
    }
    return await new Promise<{out:string; err:string; ok:boolean}>((resolve, reject) => {
      const child = spawn(id, args, {
        cwd, env: childEnv(), shell: false, detached: true,
      })
      let out = ''
      let err = ''
      let consumed = 0
      function stop() {
        if (child.pid) {
          try { process.kill(-child.pid, 'SIGKILL') } catch { child.kill('SIGKILL') }
        }
      }
      signal.addEventListener('abort', stop, { once: true })
      child.on('error', (error: NodeJS.ErrnoException) => {
        reject(new SourceError(error.code === 'ENOENT' ? 'Program bulunamadı.' : unavailable))
      })
      child.stdout.setEncoding('utf8').on('data', chunk => {
        out += chunk
        if (out.length > limit) return stop()
        if (id !== 'codex' || args[0] !== 'exec') return
        // A completed turn can precede process exit by several seconds.
        let end: number
        while ((end = out.indexOf('\n', consumed)) !== -1) {
          const line = out.slice(consumed, end)
          consumed = end + 1
          try {
            if (JSON.parse(line).type === 'turn.completed') {
              resolve({ out: out.slice(0, consumed), err, ok: true })
              return stop()
            }
          } catch {
            return stop()
          }
        }
      })
      child.stderr.setEncoding('utf8').on('data', chunk => {
        err += chunk
        if (err.length > limit) stop()
      })
      child.on('close', code => {
        signal.removeEventListener('abort', stop)
        if (signal.aborted) reject(new SourceError(timeout))
        else if (out.length > limit || err.length > limit) reject(new SourceError(unavailable))
        else resolve({out, err, ok: code === 0})
      })
      child.stdin.on('error', () => {}) // The CLI may exit before reading stdin.
      child.stdin.end(input)
    })
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}

function apiConfig(id: Endpoint) {
  if (id === 'free') {
    const key = process.env.OPENROUTER_API_KEY?.trim()
    if (!key) throw new SourceError('Sunucuda OpenRouter anahtarı eksik.')
    // Keep free traffic independent of the configurable, potentially paid endpoint.
    return { url: 'https://openrouter.ai/api/v1/chat/completions', key, model: 'openrouter/free' }
  }
  const { MODEL_URL, MODEL_KEY, MODEL_NAME } = process.env
  if (!MODEL_KEY?.trim() || !MODEL_NAME?.trim() || !MODEL_URL || !URL.canParse(MODEL_URL) ||
      new URL(MODEL_URL).protocol !== 'https:') throw new SourceError('API ayarları eksik veya geçersiz.')
  return { url: MODEL_URL, key: MODEL_KEY, model: MODEL_NAME }
}

async function checkLogin(id: Cli, signal: AbortSignal) {
  const args = id === 'claude' ? ['auth', 'status', '--json'] : ['login', 'status']
  const { ok, out, err } = await command(id, args, signal)
  if (!ok) throw new SourceError(login)
  if (id === 'claude') {
    const account = JSON.parse(out)
    if (!account.loggedIn || account.authMethod === 'api_key') throw new SourceError(login)
  } else if (!/logged in using ChatGPT/i.test(out + err)) throw new SourceError(login)
}

// API calls get 5 s. claude -p and codex exec take 5-6 s to answer in practice.
export const limits: Record<SourceId, number> = { api: 5000, claude: 12_000, codex: 12_000, free: 5000 }
const loginTtl = 60_000
const logins = new Map<Cli, { at: number; check: Promise<void> }>()

// Checks readiness before the request limit starts. A successful login check is reused for a minute.
export async function prepareSource(id: SourceId): Promise<void> {
  if (id === 'api' || id === 'free') return void apiConfig(id)
  if (id !== 'claude' && id !== 'codex') throw new SourceError(unavailable)
  const cached = logins.get(id)
  if (cached && Date.now() - cached.at < loginTtl) return cached.check
  const check = checkLogin(id, AbortSignal.timeout(5000))
  logins.set(id, { at: Date.now(), check })
  check.catch(() => { if (logins.get(id)?.check === check) logins.delete(id) })
  return check
}

export function listSources(): Promise<ModelSource[]> {
  return Promise.all((['api', 'claude', 'codex', 'free'] as const).map(async id => {
    try {
      await prepareSource(id)
      return { id, ready: true }
    } catch (error) {
      return { id, ready: false, reason: reasonFor(error) }
    }
  }))
}

async function requestApi(id: Endpoint, prompt: string, signal: AbortSignal, schema?: object) {
  const { url, key, model } = apiConfig(id)
  const messages = [{ role: 'user', content: prompt }]
  // Generic chat endpoints may reject response_format. The study parser validates both paths.
  if (schema && id === 'api') {
    messages.unshift({ role: 'system', content: 'Sadece bu şemaya uyan JSON döndür: ' + JSON.stringify(schema) })
  }
  const responseFormat = schema && id === 'free'
    ? { type: 'json_schema', json_schema: { name: 'study', strict: true, schema } }
    : undefined
  const response = await fetch(url, {
    method: 'POST', signal, redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({ model, messages, response_format: responseFormat }),
  })
  if (!response.ok || !response.body) {
    await response.body?.cancel()
    throw new SourceError(response.status === 429 ? quota : unavailable)
  }
  let data = ''
  const decoder = new TextDecoder()
  const reader = response.body.getReader()
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    data += decoder.decode(value, { stream: true })
    if (data.length > limit) {
      await reader.cancel()
      throw new SourceError(unavailable)
    }
  }
  const choice = JSON.parse(data + decoder.decode()).choices[0]
  if (choice.finish_reason === 'length' || choice.message.refusal) throw new SourceError(unavailable)
  const content = choice.message.content
  if (!Array.isArray(content)) return content
  if (!content.every(part => part?.type === 'text' && typeof part.text === 'string')) {
    throw new SourceError(unavailable)
  }
  return content.map(part => part.text).join('')
}

async function requestCli(id: Cli, prompt: string, signal: AbortSignal, schema?: object) {
  // Without CODEX_MODEL, Codex picks the default model for the learner's plan.
  const model = process.env.CODEX_MODEL?.trim()
  const args = id === 'claude'
    ? ['-p', '--output-format', 'json', '--tools', '', '--no-session-persistence',
        '--strict-mcp-config', '--setting-sources', '',
        ...(schema ? ['--json-schema', JSON.stringify(schema)] : [])]
    : ['exec', '--json', '--skip-git-repo-check', '--ephemeral', '--ignore-user-config',
        '--sandbox', 'read-only', '--disable', 'shell_tool', '--disable', 'apps', '--disable', 'plugins',
        '-c', 'project_doc_max_bytes=0', '-c', 'model_reasoning_effort="low"',
        ...(model ? ['-m', model] : []), '-']
  const { ok, out, err } = await command(id, args, signal, prompt, schema)
  function failed(): never {
    const limited = /rate.limit|usage.limit|quota|too many requests|HTTP 429/i.test(err + out)
    throw new SourceError(limited ? quota : unavailable)
  }
  if (!ok) failed()
  if (id === 'claude') {
    const response = JSON.parse(out)
    if (response.is_error) failed()
    return schema ? JSON.stringify(response.structured_output) : response.result
  }
  const events = out.trim().split('\n').map(line => JSON.parse(line))
  if (events.some(event => event.type === 'turn.failed')) failed()
  return events.findLast(event => event.type === 'item.completed' && event.item?.type === 'agent_message')?.item.text
}

export async function runSource(id: SourceId, prompt: string, signal: AbortSignal, timeoutMs = limits[id], schema?: object): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await prepareSource(id)
    signal.throwIfAborted()
    const limit = new AbortController()
    timer = setTimeout(() => limit.abort(new DOMException('Timed out', 'TimeoutError')), timeoutMs)
    const deadline = AbortSignal.any([signal, limit.signal])
    const text = id === 'api' || id === 'free'
      ? await requestApi(id, prompt, deadline, schema)
      : await requestCli(id, prompt, deadline, schema)
    if (typeof text !== 'string' || !text.trim()) throw new SourceError(unavailable)
    return text
  } catch (error) {
    throw new SourceError(reasonFor(error))
  } finally {
    clearTimeout(timer)
  }
}
