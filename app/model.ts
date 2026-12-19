import { displayGoal, t, searchKey } from "./ui-i18n";
import type { Lang,Preferences,Detection } from "./Languages";
import { lesson } from "./flow.mjs";

export type Topic = (typeof lesson)[number] & {
  status: string;
  recall?: boolean;
  priorGoal?: string;
  repeatedMeasure?: boolean;
};
export type AdaptiveSkill = "py.index" | "py.lookup";
export type AdaptiveDecision = {
  step: "advance" | "check" | "assist" | "zero" | "review" | "return" | "value";
  skill: AdaptiveSkill | null;
  reason: string;
};
export type AdaptiveSuggestion = AdaptiveDecision & {
  id: string;
  sessionId: string;
  phase: string;
  correct: boolean;
};
export type AdaptiveQuestion = {
  id: string;
  skill: AdaptiveSkill;
  prompt: string;
  key: string;
  kind: "task" | "check" | "zero" | "review" | "value";
};
export type AdaptiveState = {
  sessionId: string;
  message: string;
  question?: AdaptiveQuestion;
  pending?: string;
  original?: {
    phase: string;
    question: AdaptiveQuestion;
    draft: { answer: string; reason: string; confidence: number };
  };
  evidence: Record<
    AdaptiveSkill,
    {
      state: "untested" | "helped" | "independent" | "recheck";
      helped: number;
      independent: number;
      needsCheck: boolean;
      usedHelp: boolean;
    }
  >;
};
export type Attempt = {
  sessionId?: string;
  questionId?: string;
  kind?: AdaptiveQuestion["kind"];
  evaluation?: string;
  next?: AdaptiveDecision;
  decisionSource?: "model" | "local";
  mastered?: boolean;
  uncertain?: boolean;
  repeated?: boolean;

  id: string;
  phase: string;
  prompt?: string;
  answer: string;
  reason: string;
  confidence: number;
  help: boolean;
  support?: string;
  feedback?: string;
  correct: boolean | null;
  time: number;
};
import type { ComponentProps } from "react";
import type { Atlas } from "./Atlas";
type AtlasProps = ComponentProps<typeof Atlas>;
export type DocumentGraph = AtlasProps["graph"] & {
  source:string;
  coverage?:{pages:number; lectures:number; uncoveredPages:number[];frontMatterPages?:number[]};
};
type DocumentTask = "recognition" | "cloze" | "prerequisite" | "application" | "situation";
type DocumentAttempt = {
  taskType?:DocumentTask;needsMaterial?:boolean;
  id:string;answer:string;correct:boolean;reason:string;time:number;confidence:number;
  questionId:string;help:boolean;mastered:boolean;uncertain:boolean;repeated:boolean;
  diagnosis?:{prerequisite?:string;reason:string};
};
type DocumentQuestion = {taskType?:DocumentTask;id:string;kind:string;prompt:string;key:string;options:string[];sourcePages:number[];sourceQuote:string};
type DayRun={day:number;index:number;ids:string[];answers:DocumentAttempt[]};
export type DocumentState = {
  graph:DocumentGraph;roadmap:AtlasProps["roadmap"] & {weak:string[];scope:string[]};
  learner:AtlasProps["learner"];
  question:DocumentQuestion|null;cache:Record<string,DocumentQuestion>;activeId:string|null;
  exhausted?:boolean;feedback:DocumentAttempt|null;hints:string[];returnPoint?:{activeId:string};
  run?:DayRun;result?:DayRun;
};
export type Course = {
  sessionLearningLanguage?: Lang;
  detectedSourceLanguage?: Lang|null;
  generatedSource?: boolean;
  generationModel?: string;
  analysisModel?: string;
  builtin?: boolean;
  originalSource?: string;
  document?:DocumentState;
  adaptive?: AdaptiveState;
  ordinal?: number;
  phase?: string;
  index?: number;
  draft?: { answer: string; reason: string; confidence: number };
  goal: string;
  goalPreset?: "exam-week";
  source: string;
  nodes: Topic[];
  attempts: Attempt[];
};
export type Session = Course & {
  singlePractice?: boolean;
  returnPoint?: { index: number };
  model: string;
  phase: string;
  index: number;
  help: boolean;
  support?: string;
  feedback?: string;
  history: Course[];
};
export type Concept = {
  topic: Topic;
  incoming: number[];
  outgoing: number[];
  entries: { topic: Topic; courseIndex: number; attempts: Attempt[] }[];
};
export type SimilarityMatch = {
  index: number;
  method: "nl-sentence" | "nl-word" | "lexical";
};

declare global {
  interface Window {
    learning: {
      languages():Promise<Preferences>;
      saveLanguages(settings:Preferences):Promise<Preferences>;
      onSettings(callback:()=>void):()=>void;
      pickPDF():Promise<{raw:string;name:string;detection:Detection}|null>;
      translateDocument(language:Lang):Promise<Record<string,{title?:string;description?:string}>>;
      translateLesson(language:Lang):Promise<Topic[]>;
      evaluateAnswer(answer:string):Promise<boolean>;
      suggest(model: string, id: string): Promise<AdaptiveSuggestion>;
      feedback(model: string, data: Record<string, string>): Promise<string>;
      ask(model: string, data: Record<string, string>): Promise<string>;
      readiness(): Promise<Record<string, boolean>>;
      setKey(model: string, value: string): Promise<boolean>;
      load(): Promise<Session | null>;
      draft(draft: Course["draft"]): void;
      save(s: Session): Promise<void>;
      analyzeDocument(goal:string,text:string,model:string|undefined,language:Lang):Promise<DocumentGraph|null>;
      onDocumentProgress(callback:(message:string)=>void):()=>void;
      onLessonProgress(callback: (titles: string[]) => void): () => void;
      generate(m: string, g: string, t: string, language:Lang): Promise<Topic[] | {nodes:Topic[];source:string;generatedSource:true}>;
      similarity(
        items: { title: string; quote: string }[],
      ): Promise<SimilarityMatch[]>;
    };
  }
}

export const advice: Record<string, string> = {
  calculation:
    "Yöntemin doğru olabilir. Ara sonuçları ayrı ayrı hesaplayıp son adımı kontrol et.",
  concept:
    "Gerekçendeki kuralı aşağıdaki alıntıyla karşılaştır. Hangi koşulu farklı yorumladın?",
  uncertain:
    "Tahminini bir kenara bırak. Örneğin ilk adımını kendi soruna uygula.",
  unclear:
    "Hangi adımın zor geldiğini ayıramadım. Önce verilenleri ve aradığını yaz.",
};
export const aids: Record<string, string> = {
  get source() { return t("Kaynak"); },
  get hint() { return t("İpucu"); },
  get example() { return t("Çözümlü örnek"); },
  get reflect() { return t("Gerekçeyi gözden geçirme"); },
};
export const labels: Record<string, string> = {
  get document() { return t("Belge dersi"); },
  get review() { return t("Ön koşul tekrarı"); },
  get measure() { return t("Ön değerlendirme"); },
  get predict() { return t("Tahmin"); },
  get teach() { return t("Uygulama"); },
  get ready() { return t("Ders tamamlandı"); },
  get practice() { return t("Bağımsız çalışma"); },
  get done() { return t("Oturum özeti"); },
};
export const states: Record<string, string> = {
  get gray() { return t("Bekliyor"); },
  get recalled() { return t("Hatırlandı"); },
  get blue() { return t("Öğreniliyor"); },
  get yellow() { return t("Tekrar gerekli"); },
  get green() { return t("Uygulandı"); },
  get purple() { return t("Bağımsız çözüldü"); },
};

export function sortedCourses(session: Session): Course[] {
  return [...session.history, session].sort(
    (a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0),
  );
}

export function questionFor(topic: Topic, phase: string) {
  return (
    {
      measure: topic.measure,
      predict: topic.predict,
      teach: topic.question,
      review: topic.question,
      practice: topic.practice,
    } as Record<string, string>
  )[phase];
}

// Each concept is grouped under the first lesson it appeared in.
export function clustersOf(concepts: Concept[], courses: Course[]) {
  const used = new Map<number, number>();
  const labels: string[] = [];
  const of = concepts.map((c) => {
    const first = Math.min(...c.entries.map((e) => e.courseIndex));
    if (!used.has(first)) {
      used.set(first, labels.length);
      labels.push(displayGoal(courses[first]));
    }
    return used.get(first)!;
  });
  return { of, labels };
}

export function matches(concept: Concept, courses: Course[], query: string) {
  const q = searchKey(query);
  if (!q) return true;
  return [
    concept.topic.title,
    ...concept.entries.map((e) => displayGoal(courses[e.courseIndex])),
  ].some((v) => searchKey(v).includes(q));
}
