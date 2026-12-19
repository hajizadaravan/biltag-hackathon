export type Skill = 'discount' | 'python' | 'circuit'
export type Stage = 'probe' | 'practice' | 'check'
export type Format = 'text' | 'plain' | 'visual' | 'code' | 'lab'
export type State = 'new' | 'retry' | 'mixed' | 'practice' | 'mastered'
export type Pair = { percent: number; sale: number }
export type Lab = { wiring: 'series' | 'parallel'; removed: 'A' | 'B' }
export type Input = Pair | { cases: [Pair, Pair] } | Lab
export type Question = { id: string; skill: Skill; stage: Stage; format: Format; input: Input }
export type Answer = number | [number, number] | boolean
export type Attempt = { question: Question; correct: boolean; assisted: boolean; independent: boolean }
export type Progress = { state: State; next: Stage; format: Format }
export type Profile = { id: string; alias: string; sample: boolean }
export type SourceId = 'api' | 'claude' | 'codex' | 'free'
export type ModelSource = { id: SourceId; ready: boolean; reason?: string }
export type Snapshot = { sourceId?: SourceId; availableSkills?: Skill[]; profile: Profile; history: Attempt[]; current: Question; progress: Record<Skill, Progress> }
export type Hint = { reason?: string; questionId: string; text: string; source: 'model' | 'ready' }
export type MentorInput = { skill: Skill; format: Format; error: 'added' | 'other' | 'none' }
export type SchoolRow = { availableSkills?: Skill[]; profile: Profile; history: Attempt[]; progress: Record<Skill, Progress> }
export interface Api {
  profiles(): Promise<Profile[]>
  create(alias: string): Promise<Snapshot>
  open(profileId: string): Promise<Snapshot>
  select(profileId: string, skill: Skill, pair?: Pair): Promise<Snapshot>
  submit(profileId: string, questionId: string, attemptId: string, answer: Answer): Promise<Snapshot>
  hint(profileId: string, questionId: string): Promise<Hint>
  sources(): Promise<ModelSource[]>
  useSource(profileId: string, source: SourceId): Promise<SourceId>
  suggest(tags: Skill[], profileId?: string): Promise<Skill[]>
  classroom(): Promise<SchoolRow[]>
  explain(profileId: string, skill: Skill): Promise<string>
}
