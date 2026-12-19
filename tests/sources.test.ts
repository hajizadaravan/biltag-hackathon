import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { listSources, reasonFor, runSource } from '../src/server/sources'

let bin: string
function fake(name: string, code: string) {
  writeFileSync(join(bin, name), '#!' + process.execPath + '\n' + code, { mode: 0o700 })
}
beforeEach(() => {
  bin = mkdtempSync(join(tmpdir(), 'fake-cli-'))
  vi.stubEnv('PATH', bin)
  vi.stubEnv('MODEL_KEY', 'secret')
  vi.stubEnv('MODEL_URL', 'https://example.invalid/chat/completions')
  vi.stubEnv('MODEL_NAME', 'test')
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  rmSync(bin, { recursive: true, force: true })
})

it('distinguishes missing executable, missing subscription and logged in', async () => {
  fake('codex', "console.error('Logged in using ChatGPT')")
  const result = await listSources()
  expect(result.map(s => s.id)).toEqual(['api', 'claude', 'codex'])
  expect(result.map(s => s.ready)).toEqual([true, false, true])
  expect(result[1].reason).toMatch(/bulunamadı/)
  fake('claude', "console.log(JSON.stringify({ loggedIn:false, email:'secret' }))")
  fake('codex', "console.error('Logged in using an API key')")
  vi.stubEnv('MODEL_KEY', '')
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
