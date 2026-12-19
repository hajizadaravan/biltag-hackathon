# AGENTS.md

BİLTAG Hackathon. Alt tema 2 — Her Öğrenciye Kendi Yolu. [Plan](docs/superpowers/plans/2026-12-19-esit.md). Stack: TypeScript, Next.js App Router, Node 24 LTS, npm, `node:sqlite`, Vitest, Playwright, lokal Pyodide. Bütün kod burada, tədbir zamanı yazılır.

## Git
- `main` qorunur. Branch `<ad>/<mövzu>`, sonra PR və 1 approve. PR-ı özün merge etmə.
- Commit və PR başlığı: `feat|fix|refactor|style|test|docs|chore(<sahə>): <təsvir>`, ingiliscə.
- Co-author və AI adı yazma. `.env` commit etmə.

## Superpowers
Axın: brainstorming → writing-plans → using-git-worktrees (`.worktrees/`) → subagent-driven-development + TDD → verification → PR. `finishing-a-development-branch`-də həmişə "push + PR" seç.

## Dizayn
UI işində `design-taste-frontend` skill-i məcburidir (`npx skills add Leonxlnx/taste-skill`). Bütün interfeys T3 Code-dan ilhamlanır. [Vizual istinad və tokenlər](docs/superpowers/specs/2026-12-19-esit-design.md).

## Komanda
- Rəvan bütün dizayn, UI/UX və Mac demosuna, Qasım server və alət məntiqinə cavabdehdir. MrDanteGrey Omarchy Linux-da işləyir.
- **MrDanteGrey** Gemini-nin pulsuz planındadır, limiti azdır. Ona yüngül və təcrid olunmuş işlər verilir: hazır plandan bir task, tək komponent, mətn və kontent, seed data, kiçik bug fix, mövcud koda test. Arxitektura, DB, auth və çox fayla toxunan iş ona verilmir.
- Onun agenti brainstorming və subagent addımlarını keçir, hazır planı `executing-plans` ilə icra edir. Lazım olan faylları oxuyur, bütün repoya göz gəzdirmir.

## Toqquşma
- 3 nəfər paralel işləyir. Hər feature-un sahibi var. Başqasının spec və planına toxunma.
- İşə başlayanda draft PR aç.
- Ortaq fayllar (deps, lock, DB sxemi, routing, tema) ayrıca kiçik PR ilə dəyişir. Lock konfliktində faylı yenidən yarat.
- Skelet, DB və auth hamıdan əvvəl `main`-ə düşür.
