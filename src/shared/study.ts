import type { SourceId } from './contracts'

export type Turn = {
  kind: 'ask' | 'submit'
  text: string
  reply: string
  source: SourceId
  accepted: boolean
}
export type Lesson = {
  explanation: string
  example: string
  task: string
  source: SourceId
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
  source: SourceId
}
export type StudyAction =
  | { action: 'list'; profile: string }
  | { action: 'create'; profile: string; goal: string; source: SourceId }
  | ({ profile: string; id: string; version: number; source: SourceId } & (
      | { action: 'select'; index: number }
      | { action: 'ask' | 'submit'; text: string }
    ))
