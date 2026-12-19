import type { Attempt, Hint, MentorInput, Skill, SourceId } from '../shared/contracts'
import { limits, prepareSource, reasonFor, runSource } from './sources'

const questions = {
  base: 'İndirim hangi fiyat üzerinden yapıldı?',
  remaining: 'Ödenen tutar ilk fiyatın yüzde kaçına karşılık geliyor?',
  diagram: 'Şemada bütünün hangi kısmı ödenen tutarı gösteriyor?',
}

function choices(input: MentorInput) {
  const options: Record<string, string> = { base: questions.base, remaining: questions.remaining }
  if (input.format === 'visual') options.diagram = questions.diagram
  return options
}

// Models often wrap JSON in a code fence or a sentence. Read only the first balanced object.
function firstObject(raw: string) {
  const start = raw.indexOf('{')
  if (start === -1) throw new Error('No JSON object')
  let depth = 0
  let quoted = false
  for (let i = start; i < raw.length; i++) {
    const char = raw[i]
    if (quoted) {
      if (char === '\\') i++
      else if (char === '"') quoted = false
    } else if (char === '"') quoted = true
    else if (char === '{') depth++
    else if (char === '}' && --depth === 0) return raw.slice(start, i + 1)
  }
  throw new Error('Unclosed JSON object')
}

async function choose(source: SourceId, context: object, options: Record<string, string>, signal: AbortSignal, note = '') {
  signal.throwIfAborted()
  const prompt = 'Choose the best option for the context. Return only JSON {"id":"<option key>"}. No tools.\n' +
    note + JSON.stringify({ context, options })
  const raw = await runSource(source, prompt, signal)
  const result = JSON.parse(firstObject(raw))
  if (!result || typeof result.id !== 'string' || Object.keys(result).length !== 1 ||
      !Object.hasOwn(options, result.id)) throw new Error('Invalid selection')
  return result.id as string
}

const errors = 'Error kinds: added = the student added the percent to the sale price instead of dividing; ' +
  'other = a different wrong answer; none = no wrong answer yet.\n'

export function ask(input: MentorInput, signal: AbortSignal, source: SourceId = 'api'): Promise<string> {
  const { skill, format, error } = input
  return choose(source, { skill, format, error }, choices(input), signal, errors)
}

// The login check runs first, so only the model call itself counts toward the source's limit.
async function timed<T>(source: SourceId, run: (signal: AbortSignal) => Promise<T>) {
  await prepareSource(source)
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(controller.signal.reason)
    }, limits[source] ?? limits.api)
  })
  try {
    return await Promise.race([run(controller.signal), deadline])
  } finally {
    clearTimeout(timer)
  }
}

export async function hintFor(source: SourceId, input: MentorInput, questionId: string): Promise<Hint> {
  try {
    const key = await timed(source, signal => ask(input, signal, source))
    return { questionId, source: 'model', text: choices(input)[key] }
  } catch (error) {
    const text = input.error === 'added' ? questions.base : questions.remaining
    return { questionId, source: 'ready', text, reason: reasonFor(error) }
  }
}

export async function suggestFor(source: SourceId, tags: Skill[]): Promise<Skill[]> {
  const allowed = [...new Set(tags)]
  if (allowed.length < 2) return allowed
  const options = Object.fromEntries(allowed.map(tag => [tag, tag]))
  try {
    const id = await timed(source, signal => choose(source, { task: 'goal', tags: allowed }, options, signal))
    return allowed.filter(tag => tag === id)
  } catch {
    return allowed
  }
}

export async function explainFor(source: SourceId, skill: Skill, history: Attempt[]) {
  const attempts = history.filter(a => a.question.skill === skill)
  if (!attempts.length) return 'Henüz denenmedi.'
  const events = attempts.slice(-5).map(({ question, correct, assisted, independent }) =>
    ({ format: question.format, stage: question.stage, correct, assisted, independent }))
  const last = events.at(-1)!
  const result = last.correct ? 'doğru' : 'yanlış'
  const detail = last.assisted ? 'İpucu kullanıldı.' : last.independent ? 'Yardımsız yanıtlandı.' : 'Alıştırma yapıldı.'
  const options = {
    last: 'Son yanıt ' + result + '. ' + detail,
    summary: attempts.length + ' denemede ' + attempts.filter(a => a.correct).length + ' doğru yanıt var. Son yanıt ' + result + '.',
  }
  try {
    const id = await timed(source, signal => choose(source, { task: 'explain', skill, events }, options, signal))
    return options[id as keyof typeof options]
  } catch {
    return options.last
  }
}
