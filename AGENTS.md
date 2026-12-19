# AGENTS.md

BİLTAG Hackathon. 3 kateqoriyadan biri seçiləcək. Kateqoriya: _seçilməyib_. Stack: _seçilməyib_, özbaşına seçmə. Bütün kod burada, tədbir zamanı yazılır.

## Git
- `main` qorunur. Branch `<ad>/<mövzu>`, sonra PR və 1 approve. PR-ı özün merge etmə.
- Commit və PR başlığı: `feat|fix|refactor|style|test|docs|chore(<sahə>): <təsvir>`, ingiliscə.
- Co-author və AI adı yazma. `.env` commit etmə.

## Superpowers
Axın: brainstorming → writing-plans → using-git-worktrees (`.worktrees/`) → subagent-driven-development + TDD → verification → PR. `finishing-a-development-branch`-də həmişə "push + PR" seç.

## Dizayn
UI işində `design-taste-frontend` skill-i məcburidir (`npx skills add Leonxlnx/taste-skill`). Tema və tokenlər spec-də bir dəfə təyin olunur.

## Toqquşma
- 3 nəfər paralel işləyir. Hər feature-un sahibi var. Başqasının spec və planına toxunma.
- İşə başlayanda draft PR aç.
- Ortaq fayllar (deps, lock, DB sxemi, routing, tema) ayrıca kiçik PR ilə dəyişir. Lock konfliktində faylı yenidən yarat.
- Skelet, DB və auth hamıdan əvvəl `main`-ə düşür.
