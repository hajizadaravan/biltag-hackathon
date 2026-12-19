# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

The interface is a Next.js static export running inside an Electron window on macOS (Apple Silicon). Native helpers are Swift binaries. The window is desktop-first; narrow widths down to about 760 px must still work.

## Users

One learner working alone at a Mac, for long stretches. They set their own learning goal, bring their own material (a lecture PDF, pasted text, a list of formulas, or one of the built-in examples) and study it until they can apply it without help. Any subject. Preparing for an exam is one important case, not the only one.

Typical scene: a university student at a desk or in a library with a course PDF open in Zehin, reading a lesson, answering, checking a weak topic on the map, then coming back the next day to continue where the plan says.

## Product Purpose

Zehin is a personal adaptive learning workspace. The learner defines a goal, imports a PDF or text, and gets lessons grounded in that source. Zehin finds what the learner already knows, discovers missing prerequisites, teaches through questions, and keeps evidence for every claim of mastery.

Success means the learner can tell, at any moment, what they know independently, what they only solved with help, and what to study next, and that this picture is backed by their own answers.

## Positioning

Mastery is evidence, not a score. Every answer is stored with the learner's confidence and reasoning; assisted and independent results are kept apart; a topic only counts as known when it was applied without help, and transfer to a new context is checked with a new question. The knowledge graph and the roadmap are built from the learner's own source and show which attempts justify each state.

## Operating Context

- Long reading and thinking sessions; the lesson is the main surface and should read like a document.
- Material: lecture PDFs (for example a 96-page Azerbaijani course with 17 lectures and 166 concepts), pasted text, formulas, built-in Python and sales examples.
- Lesson content is often Azerbaijani; interface labels are mostly Turkish, with Azerbaijani labels in the document lesson and map views. Both must render correctly (ə, ı, ş, ğ, ç, ö, ü).
- Keyboard-heavy use: ⌘K command list, ⌘B sidebar, ⌘J right panel, ⌘, settings, Esc closes the top layer, number keys pick options, arrows move between options.
- Personal data lives as plain JSON under ~/Documents/Learning/Mac, or under LEARNING_ROOT for separate sessions and demos.

## Capabilities and Constraints

### Implemented

- Lessons from a goal and source text, from a PDF (document lessons with page citations), from formulas (Formül atölyesi), from Apple Intelligence on-device text practice, and from built-in offline examples (Python lists, classic and adaptive; sales data).
- Diagnostic questions before teaching; adaptive probes that branch on the learner's answer and stated reasoning.
- Answer, confidence (slider) and reasoning are stored separately for every attempt.
- Prerequisite discovery and review: a wrong answer can route to a prerequisite and return to the original question with the draft restored.
- Hints, worked examples and source opening during practice; assisted and independent results are recorded and shown differently.
- Independent re-check with a new question after assisted practice; transfer to a second goal.
- Selection actions in the lesson: Sor (side question answered by the selected model, or source sentences offline) and Alıntıla (quote into the reasoning).
- Right panel with Plan, Yan soru and Araçlar; resizable, pinned or floating.
- Plan panel with the learning path and a session prerequisite map.
- Global knowledge map across lessons (graph and list), with evidence per concept.
- Document atlas: knowledge graph grouped by lecture, roadmap tree, topic tree and a multi-day study plan with practice days and a final test.
- Model settings: Claude CLI, Codex CLI, OpenAI API, OpenRouter (free models), Ollama, Apple Intelligence, and offline local mode. Keys stay in the macOS Keychain.
- Appearance settings: preset themes, per-color overrides, theme JSON import and export, follow macOS, reading font, size 12 to 24 px, column width, serif titles, compact history, code ligatures.
- Session history grouped as Devam eden, Tamamlanan, Eski kayıtlar; search; resume where the learner stopped.

### Planned, not implemented

Do not show these as working features: dictation and voice reasoning, image paste and file attachments in answers, diagrams and interactive demos generated inside lessons, importing outside notes into the graph, plugins, prompt editing, cost estimates, cloud sync. Cloud-model lesson generation exists but is not part of the tested demo path.

### Constraints

- Local-first. Cloud AI providers are optional and must say when text leaves the Mac.
- The app must keep working fully offline in local mode.
- Existing user data, saved appearance settings and saved layout must keep loading after any visual change.
- Existing smoke tests drive the real window through class names and roles; visual changes must keep them passing.
- No emojis anywhere in the interface.

## Brand Commitments

- Name: Zehin. BİLTAG is the hackathon, not the product.
- Binding visual reference for the current redesign: the Notion desktop workspace (sidebar, document pages, page properties, database views, settings dialog), documented in ~/Documents/Zehin-Notion/DESIGN.md with reference screenshots in ~/Documents/Zehin-Notion/references/. Notion's logo, emoji page icons and example data are not copied.
- Icons: Lucide, one stroke weight (1.5), 16 to 20 px.
- Default appearance follows macOS light or dark (decided by Rəvan on 19 December 2026).
- Knowledge map: free, organic network with concepts grouped by lecture. Learning path: a tree that branches from top to bottom. Detail panels open only on selection.
- Selection actions keep their Turkish names: Sor, Alıntıla. Other reference labels: Sen, Nasıl düşündün?, Sonraki soru.

## Evidence on Hand

- Real course session: ~/Documents/Zehin-Atlas-2026/session (Multimediya texnologiyaları, 17 lectures, 166 concepts, 116 prerequisite links). Always work on a copy; never write into it.
- Built-in offline demo lessons and the demo script in DEMO.md.
- No testimonials, usage numbers or benchmarks exist. Do not invent them.

## Product Principles

1. The lesson is a document. Reading and thinking come first; everything else sits around it and stays quiet until needed.
2. Evidence over claims. Every state the interface shows (known, assisted, independent, needs review) traces back to attempts the learner can open.
3. Never lose the learner's work. Drafts, reasoning and confidence survive detours, model errors and restarts.
4. Subject-independent. Nothing in the interface assumes a field, a language or exam preparation.
5. Honest about the machine. Say which model answers, when text leaves the Mac, and what is planned versus working.

## Accessibility & Inclusion

Keyboard operation for every core flow (questions, maps, panels, settings). Visible focus. Body text contrast at least 4.5:1 in every preset theme. Respect reduced motion. State is never carried by color alone: the graph and roadmap pair color with an icon or label.
