// One visual language for learning states across every surface (lesson,
// plan panel, session map, knowledge map, atlas). Labels stay with each
// surface because the copy differs per language; icon and tone come from here.
//
// Meaning, everywhere:
//   independent  solved without help (transfer confirmed)  purple, badge-check
//   assisted     applied correctly with help or after review  green, circle-check
//   review       needs another look, low confidence  yellow, circle-alert
//   wrong        wrong answer or misconception  red, circle-x
//   active       the current topic  blue, circle-dot
//   recalled     remembered from an earlier lesson  blue, history
//   untested     not checked yet  gray, circle
export const mastery = {
  untested: { icon: "circle", tone: "gray" },
  active: { icon: "circle-dot", tone: "blue" },
  recalled: { icon: "history", tone: "blue" },
  assisted: { icon: "circle-check", tone: "green" },
  independent: { icon: "badge-check", tone: "purple" },
  review: { icon: "circle-alert", tone: "yellow" },
  wrong: { icon: "circle-x", tone: "red" },
} as const;

export type Mastery = keyof typeof mastery;

// Result of one answer: correct, wrong or not graded.
export const result = (correct: boolean | null | undefined) =>
  correct == null
    ? ({ icon: "circle-dashed", tone: "gray" } as const)
    : correct
      ? mastery.assisted
      : mastery.wrong;
