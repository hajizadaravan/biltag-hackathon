# Zehin

Zehin is a macOS app for learning from your own material. You set a goal and bring a lecture PDF, some notes or a list of formulas. Zehin turns that into lessons, questions and a study route, all grounded in the source.

It doesn't hand out a score and call it mastery. Every answer is saved together with how sure you were and how you reasoned. Answers you got with help are kept apart from the ones you solved on your own. A topic only counts as learned once you have applied it without help, and Zehin checks that again with a fresh question in a new context.

Built for the BİLTAG Hackathon 2026, under the theme *Her Öğrenciye Kendi Yolu* ("a path of their own for every student").

![A lesson in progress](screenshots/lesson.jpg)

## What it does

- **Lessons from your source.** Paste text, import a text-based PDF or start from a formula list. Questions and explanations quote the source, and PDF lessons cite page numbers.
- **Diagnosis first.** A short check comes before any teaching. Adaptive lessons branch on both your answer and the reason you give, so two students with the same wrong answer can get different next questions.
- **Prerequisites when you get stuck.** A wrong answer can send you to an earlier topic. When you come back, your draft answer is still there.
- **Evidence instead of a grade.** Confidence, reasoning, hints and opened sources are recorded for every attempt. A guess or a low-confidence answer stays marked for review even when it is right.
- **Knowledge map and route.** A PDF becomes a graph of concepts grouped by lecture, plus a route that respects prerequisites and a day-by-day plan ending in a practice exam.
- **Works offline.** The built-in lessons and the rule-based PDF analysis need no model. If you want one, you can pick Apple Intelligence or Ollama on the Mac itself, or Claude, Codex, OpenAI or OpenRouter. The app says so before any text leaves your computer.

![Knowledge map with the attempts behind each topic](screenshots/evidence-map.jpg)

The interface is available in Turkish, Azerbaijani and English, and the teaching language can be set separately.

## Requirements

- A Mac with Apple Silicon
- Node.js 26 and the Xcode command line tools (the native helpers are built with `swiftc`)
- [Poppler](https://poppler.freedesktop.org) for PDF import: `brew install poppler`
- Optional: [Ollama](https://ollama.com) with a local model, a signed-in Claude Code or Codex CLI, or an OpenAI or OpenRouter API key. Keys are stored in the macOS Keychain.

## Running it

```sh
npm ci
npm run build
npm start
```

`npm run dist` builds an unsigned DMG into `dist/v1`. Since the app isn't signed, macOS will ask for confirmation the first time you open it.

To try a clean session without touching your own data, run `npm run demo:build` and then open `Demo.command`. `Demo.command --seeded` starts with one finished Python lesson and a sales lesson in progress.

Shortcuts: ⌘K opens the command list, ⌘B the sidebar, ⌘J the right panel and ⌘, the settings. Esc closes the top layer.

## Your data

Everything is stored as plain JSON in `~/Documents/Learning/Mac`. Set `LEARNING_ROOT` to use another folder. Nothing goes to a cloud service unless you choose a cloud model.

## Tests

```sh
npm test
```

The `*-smoke.cjs` scripts drive the real Electron window with Playwright. Each one runs on a temporary data folder. Pass the path of a packaged app to test a build instead of the source. A few of them need extra setup: `document-smoke.cjs` takes a PDF path, `ollama-smoke.cjs` needs a running Ollama and `apple-smoke.cjs` needs Apple Intelligence.

## Known limits

- The offline PDF analysis works best on structured lecture notes with clear headings and definitions. On other documents, concept names can come out as sentence fragments.
- Small local models are slow on long PDFs. With qwen3:4b, a 26-page document takes around 40 minutes to analyze.
- Apple Intelligence is only used for short text lessons, and not every language is supported on every Mac.
- Scanned PDFs without a text layer can't be read.

## Fonts

Inter, JetBrains Mono and CMU Serif are bundled under the SIL Open Font License. The license files are in `app/fonts`.
