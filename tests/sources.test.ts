import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

type Sources = typeof import('../src/server/sources')
let listSources: Sources['listSources']
let reasonFor: Sources['reasonFor']
let runSource: Sources['runSource']

let bin: string
// Real-time waits that fake setTimeout cannot stall.
function tick() { return new Promise(resolve => setImmediate(resolve)) }
async function until(done: () => boolean) { while (!done()) await tick() }
async function pause(ms: number) { const end = performance.now() + ms; await until(() => performance.now() >= end) }
function fake(name: string, code: string) {
  writeFileSync(join(bin, name), '#!' + process.execPath + '\n' + code, { mode: 0o700 })
}
beforeEach(async () => {
  // A fresh module per test keeps the cached login checks of one fake CLI out of the next.
  vi.resetModules()
  ;({ listSources, reasonFor, runSource } = await import('../src/server/sources'))
  bin = mkdtempSync(join(tmpdir(), 'fake-cli-'))
  vi.stubEnv('PATH', bin)
  vi.stubEnv('MODEL_KEY', 'secret')
  vi.stubEnv('MODEL_URL', 'https://example.invalid/chat/completions')
  vi.stubEnv('MODEL_NAME', 'test')
  vi.stubEnv('OPENROUTER_API_KEY', '')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  rmSync(bin, { recursive: true, force: true })
})

it('distinguishes missing executable, missing subscription and logged in', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  fake('codex', "console.error('Logged in using ChatGPT')")
  const result = await listSources()
  expect(result.map(s => s.id)).toEqual(['api', 'claude', 'codex', 'free'])
  expect(result.map(s => s.ready)).toEqual([true, false, true, false])
  expect(result[1].reason).toMatch(/bulunamadı/)
  fake('claude', "console.log(JSON.stringify({ loggedIn:false, email:'secret' }))")
  fake('codex', "console.error('Logged in using an API key')")
  vi.stubEnv('MODEL_KEY', '')
  vi.advanceTimersByTime(61_000) // past the cached codex login
  const unavailable = await listSources()
  expect(unavailable.every(s => !s.ready)).toBe(true)
  expect(unavailable[1].reason).toMatch(/Giriş/)
  expect(JSON.stringify(unavailable)).not.toContain('secret')
})

it.each(['claude','codex'] as const)('uses only stdin in an empty workspace for %s', async id => {
  fake(id, `
    if (process.argv[2] === 'auth') console.log('{"loggedIn":true}')
    else if (process.argv[2] === 'login') console.error('Logged in using ChatGPT')
    else {
      const prompt = require('node:fs').readFileSync(0, 'utf8')
      if (prompt.trim() !== 'pick one' || process.argv.join(' ').includes('pick one') ||
          require('node:fs').readdirSync('.').length || process.env.MODEL_KEY) process.exit(1)
      const result = JSON.stringify({id:'base'})
      console.log(JSON.stringify(process.argv[2] === 'exec'
        ? {type:'item.completed',item:{type:'agent_message',text:result}} : {result}))
    }
  `)
  expect(await runSource(id, 'pick one', AbortSignal.timeout(2000))).toBe('{"id":"base"}')
})

it('aborts a hanging process and sanitizes quota errors', async () => {
  fake('codex', "if(process.argv[2]==='login') console.error('Logged in using ChatGPT'); else setInterval(()=>{},1000)")
  await expect(runSource('codex', 'pick', AbortSignal.timeout(300))).rejects.toThrow()
  fake('claude', "if(process.argv[2]==='auth') console.log(JSON.stringify({loggedIn:true})); else {console.error('rate limit secret');process.exit(1)}")
  expect(await runSource('claude', 'pick', AbortSignal.timeout(1500)).catch(reasonFor)).toMatch(/limit/i)
  expect(reasonFor(new Error('secret'))).not.toContain('secret')
})

it('uses the configured chat endpoint and keeps credentials out of the body', async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({choices:[{message:{content:'ok'}}]}))
  vi.stubGlobal('fetch', fetch)
  expect(await runSource('api', 'pick', AbortSignal.timeout(1000))).toBe('ok')
  expect(fetch.mock.calls[0][0]).toBe(process.env.MODEL_URL)
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ model:'test', messages:[{role:'user',content:'pick'}] })
})

it('does not treat unexpected source IDs as executable names', async () => {
  await expect(runSource('unknown' as 'codex', 'pick', AbortSignal.timeout(1000))).rejects.toThrow('Model yanıt vermedi.')
})

const studySchema = {
  type: 'object',
  properties: { title: { type: 'string' } },
  additionalProperties: false,
  required: ['title'],
}

it('uses a dedicated key and free-only structured routing without a paid fallback', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: '{"title":"Ders"}' } }] }))
    .mockResolvedValueOnce(new Response('private provider error', { status: 429 }))
  vi.stubGlobal('fetch', fetch)
  await expect(runSource('free', 'goal', AbortSignal.timeout(1000))).rejects.toThrow(/OpenRouter/)
  expect(fetch).not.toHaveBeenCalled()
  vi.stubEnv('OPENROUTER_API_KEY', 'secret-free-key')
  expect(await listSources()).toContainEqual({ id: 'free', ready: true })
  const ask = () => runSource('free', 'goal', AbortSignal.timeout(1000), 1000, studySchema)
  await expect(ask()).resolves.toBe('{"title":"Ders"}')
  const [url, request] = fetch.mock.calls[0]
  expect(url).toBe('https://openrouter.ai/api/v1/chat/completions')
  expect(request.headers.Authorization).toBe('Bearer secret-free-key')
  expect(request.body).not.toContain('secret-free-key')
  expect(JSON.parse(request.body)).toMatchObject({
    model: 'openrouter/free',
    response_format: { type: 'json_schema', json_schema: { strict: true, schema: studySchema } },
  })
  await expect(ask()).rejects.toThrow(/limit/i)
  expect(fetch).toHaveBeenCalledTimes(2)
})

it('sends the shared schema as instructions to generic chat endpoints and joins text blocks', async () => {
  const content = [{ type: 'text', text: '{"title":' }, { type: 'text', text: '"Test"}' }]
  const fetch = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content } }] }))
  vi.stubGlobal('fetch', fetch)
  await expect(runSource('api', 'goal', AbortSignal.timeout(1000), 1000, studySchema))
    .resolves.toBe('{"title":"Test"}')
  const request = JSON.parse(fetch.mock.calls[0][1].body)
  expect(request.messages[0].content).toContain(JSON.stringify(studySchema))
  expect(request.messages.at(-1).content).toBe('goal')
})

it('reads the validated Claude payload and rejects missing structured answers', async () => {
  fake('claude', `
    if (process.argv[2] === 'auth') console.log('{"loggedIn":true}')
    else {
      const pos = process.argv.indexOf('--json-schema')
      const schema = JSON.parse(process.argv[pos + 1])
      console.log(JSON.stringify({ result: 'summary', structured_output: schema }))
    }
  `)
  const ask = () => runSource('claude', 'goal', AbortSignal.timeout(3000), 3000, studySchema)
  expect(JSON.parse(await ask())).toEqual(studySchema)
  fake('claude', 'console.log(JSON.stringify({ result: "no structured answer" }))')
  await expect(ask()).rejects.toThrow('Model yanıt vermedi.')
})

it('allows rate limits as a study topic in a successful response', async () => {
  fake('claude', `
    if (process.argv[2] === 'auth') console.log('{"loggedIn":true}')
    else console.log(JSON.stringify({ is_error: false, structured_output: { title: 'API rate limits' } }))
  `)
  const result = await runSource('claude', 'goal', AbortSignal.timeout(3000), 3000, studySchema)
  expect(JSON.parse(result)).toEqual({ title: 'API rate limits' })
})

it('accepts a completed Codex turn without waiting for slow CLI shutdown', async () => {
  fake('codex', `
    if (process.argv[2] === 'login') console.error('Logged in using ChatGPT')
    else {
      console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'ok'}}))
      console.log(JSON.stringify({type:'turn.completed'}))
      setInterval(() => {}, 1000)
    }
  `)
  expect(await runSource('codex', 'pick', AbortSignal.timeout(1200))).toBe('ok')
})

it('passes the login identity to subscription CLIs but keeps API secrets out', async () => {
  vi.stubEnv('USER', 'learner')
  vi.stubEnv('LOGNAME', 'learner')
  vi.stubEnv('CLAUDE_CONFIG_DIR', '/tmp/claude-config')
  vi.stubEnv('ANTHROPIC_API_KEY', 'sk-secret')
  // Claude Code finds its keychain entry through the login user.
  fake('claude', `
    const { USER, LOGNAME, CLAUDE_CONFIG_DIR, ANTHROPIC_API_KEY, MODEL_KEY } = process.env
    if (process.argv[2] === 'auth') console.log(JSON.stringify({ loggedIn: Boolean(USER && LOGNAME) }))
    else console.log(JSON.stringify({ result: JSON.stringify({ USER, LOGNAME, CLAUDE_CONFIG_DIR, ANTHROPIC_API_KEY, MODEL_KEY }) }))
  `)
  expect((await listSources()).find(s => s.id === 'claude')?.ready).toBe(true)
  expect(JSON.parse(await runSource('claude', 'pick', AbortSignal.timeout(2000))))
    .toEqual({ USER: 'learner', LOGNAME: 'learner', CLAUDE_CONFIG_DIR: '/tmp/claude-config' })
})

it('leaves an unset config directory out of the child environment', async () => {
  vi.stubEnv('CLAUDE_CONFIG_DIR', undefined)
  fake('claude', `
    if (process.argv[2] === 'auth') console.log('{"loggedIn":true}')
    else console.log(JSON.stringify({ result: String('CLAUDE_CONFIG_DIR' in process.env) }))
  `)
  expect(await runSource('claude', 'pick', AbortSignal.timeout(2000))).toBe('false')
})

it('caches a successful login check for a minute and rechecks a failed one', async () => {
  const log = join(bin, 'checks')
  fake('claude', `
    const fs = require('node:fs')
    fs.appendFileSync(${JSON.stringify(log)}, 'x')
    console.log(JSON.stringify({ loggedIn: fs.readFileSync(${JSON.stringify(log)}, 'utf8').length > 1 }))
  `)
  const checks = () => readFileSync(log, 'utf8').length
  vi.useFakeTimers({ toFake: ['Date'] })
  expect((await listSources())[1].ready).toBe(false)
  expect((await listSources())[1].ready).toBe(true)
  expect(checks()).toBe(2)
  vi.advanceTimersByTime(59_000)
  expect((await listSources())[1].ready).toBe(true)
  expect(checks()).toBe(2)
  vi.advanceTimersByTime(2_000)
  await listSources()
  expect(checks()).toBe(3)
})

it('gives a subscription CLI twelve seconds after its login check', async () => {
  const started = join(bin, 'started')
  fake('claude', `
    if (process.argv[2] === 'auth') console.log('{"loggedIn":true}')
    else { require('node:fs').writeFileSync(${JSON.stringify(started)}, ''); setInterval(() => {}, 1000) }
  `)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  let settled = false
  const pending = runSource('claude', 'pick', new AbortController().signal).finally(() => { settled = true })
  pending.catch(() => {})
  await until(() => existsSync(started))
  await vi.advanceTimersByTimeAsync(11_999)
  await pause(300)
  expect(settled).toBe(false)
  await vi.advanceTimersByTimeAsync(1)
  await expect(pending).rejects.toThrow('Yanıt süresi doldu.')
})

it('lets Codex use its own default model unless CODEX_MODEL is set', async () => {
  fake('codex', `
    if (process.argv[2] === 'login') console.error('Logged in using ChatGPT')
    else console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:JSON.stringify(process.argv.slice(2))}}))
  `)
  vi.stubEnv('CODEX_MODEL', '')
  const args = JSON.parse(await runSource('codex', 'pick', AbortSignal.timeout(2000)))
  expect(args).not.toContain('-m')
  expect(args.join(' ')).not.toMatch(/gpt/)
  vi.stubEnv('CODEX_MODEL', 'gpt-test')
  const chosen: string[] = JSON.parse(await runSource('codex', 'pick', AbortSignal.timeout(2000)))
  expect(chosen.slice(chosen.indexOf('-m'), chosen.indexOf('-m') + 2)).toEqual(['-m', 'gpt-test'])
  expect(chosen.at(-1)).toBe('-')
})

it('supplies a private structured response schema to Codex for study calls', async () => {
  fake('codex', `
    if (process.argv[2] === 'login') console.error('Logged in using ChatGPT')
    else {
      const pos = process.argv.indexOf('--output-schema')
      const text = pos < 0 ? 'missing' : require('node:fs').readFileSync(process.argv[pos+1], 'utf8')
      console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text}}))
    }
  `)
  const schema = {type:'object',properties:{}}
  expect(await runSource('codex','goal',AbortSignal.timeout(3000),3000,schema)).toBe(JSON.stringify(schema))
})
