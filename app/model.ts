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
export type Course = {
  adaptive?: AdaptiveState;
  ordinal?: number;
  phase?: string;
  index?: number;
  draft?: { answer: string; reason: string; confidence: number };
  goal: string;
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
      suggest(model: string, id: string): Promise<AdaptiveSuggestion>;
      feedback(model: string, data: Record<string, string>): Promise<string>;
      ask(model: string, data: Record<string, string>): Promise<string>;
      readiness(): Promise<Record<string, boolean>>;
      setKey(model: string, value: string): Promise<boolean>;
      load(): Promise<Session | null>;
      draft(draft: Course["draft"]): void;
      save(s: Session): Promise<void>;
      onLessonProgress(callback: (titles: string[]) => void): () => void;
      generate(m: string, g: string, t: string): Promise<Topic[]>;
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
  source: "Kaynak",
  hint: "İpucu",
  example: "Çözümlü örnek",
  reflect: "Gerekçeyi gözden geçirme",
};
export const labels: Record<string, string> = {
  review: "Ön koşul tekrarı",
  measure: "Ön değerlendirme",
  predict: "Tahmin",
  teach: "Uygulama",
  ready: "Ders tamamlandı",
  practice: "Bağımsız çalışma",
  done: "Oturum özeti",
};
export const states: Record<string, string> = {
  gray: "Bekliyor",
  recalled: "Hatırlandı",
  blue: "Öğreniliyor",
  yellow: "Tekrar gerekli",
  green: "Uygulandı",
  purple: "Bağımsız çözüldü",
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
      labels.push(courses[first]?.goal ?? "");
    }
    return used.get(first)!;
  });
  return { of, labels };
}

export function matches(concept: Concept, courses: Course[], query: string) {
  const q = query.trim().toLocaleLowerCase("tr");
  if (!q) return true;
  return [
    concept.topic.title,
    ...concept.entries.map((e) => courses[e.courseIndex].goal),
  ].some((v) => v.toLocaleLowerCase("tr").includes(q));
}
