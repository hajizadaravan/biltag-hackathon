import type { SourceId } from './contracts'

export type StudySource = SourceId | 'starter'

type Reflection = {
  confidence?: number
  note?: string
}

export type Turn = Reflection & {
  kind: 'ask' | 'submit'
  text: string
  reply: string
  example?: string
  source: StudySource
  accepted: boolean
}
export type Lesson = {
  explanation: string
  example: string
  task: string
  choices?: string[]
  source: StudySource
}
export type Topic = {
  title: string
  parent: number | null
  lesson?: Lesson
  turns: Turn[]
}
export type Study = {
  id: string
  goal: string
  topics: Topic[]
  current: number
  version: number
  source: StudySource
}
export type StudyAction =
  | { action: 'list'; profile: string }
  | { action: 'starter'; profile: string }
  | { action: 'create'; profile: string; goal: string; source: SourceId }
  | ({ profile: string; id: string; version: number; source: StudySource } & (
      | { action: 'select'; index: number }
      | ({ action: 'submit'; text: string } & Reflection)
    ))
