# AGENTS.md

Bu repoda işləyən hər kəs və hər agent bu faylı oxuyub ona əməl edir.

## Layihə

BİLTAG Hackathon (19–20 dekabr 2026). Təşkilatçılar üç kateqoriya verəcək, biz onlardan birini seçəcəyik. Kateqoriyalar və qiymətləndirmə kriteriyaları tədbirdə açıqlanacaq. Hələlik məhsul, stack və qovluq quruluşu seçilməyib.

- Seçilən kateqoriya: _hələ seçilməyib_
- Kriteriyalar: _hələ açıqlanmayıb_

- Stack, framework və ya kitabxana özbaşına seçmə. Seçim brainstorming mərhələsində edilir və spec-ə yazılır.
- Kriteriyalar açıqlananda bu bölmə yenilənir: məhsulun qısa təsviri, stack, işə salma və test əmrləri.
- Bütün kod tədbir zamanı bu repoda yazılır. Başqa layihədən hazır kodu köçürmə.

## Git qaydaları

`main` qorunur. Ora birbaşa push olmur, hər dəyişiklik PR ilə gəlir.

1. İşə başlamazdan əvvəl: `git switch main && git pull`.
2. Yeni branch aç: `<ad>/<mövzu>`, məsələn `gasim/login-form`, `ravan/db-schema`.
3. Kiçik və tez-tez commit et. Mesajlar Conventional Commits formatında yazılır (aşağıya bax).
4. PR açmazdan əvvəl `main`-i öz branch-ına götür (`git pull --rebase origin main`), konflikt varsa özün həll et.
5. PR-ı aç: `gh pr create --fill`. PR başlığı da commit formatında olur, çünki squash merge-də `main`-ə o düşür. PR-ın birləşməsi üçün bir nəfərin approve-u lazımdır.
6. Birləşmədən sonra branch avtomatik silinir. Növbəti iş üçün yenidən 1-ci addımdan başla.

### Commit formatı

`<tip>(<sahə>): <qısa təsvir>`. Sahə istəyə bağlıdır. Təsvir ingiliscə, kiçik hərflə, sonda nöqtəsiz yazılır.

| Tip | Nə vaxt |
|---|---|
| `feat` | yeni funksiya |
| `fix` | xəta düzəlişi |
| `refactor` | davranışı dəyişməyən kod dəyişikliyi |
| `style` | formatlama, boşluqlar (UI stili deyil, o `feat` və ya `fix`-dir) |
| `test` | test əlavəsi və ya düzəlişi |
| `docs` | sənəd, spec, plan, bu fayl |
| `chore` | asılılıqlar, konfiqurasiya, build |

Nümunələr: `feat(auth): add login form`, `fix(api): handle empty response`, `docs: add onboarding spec`.

Agentlər üçün əlavə:

- `main`-ə push etmə, PR-ı özün birləşdirmə.
- Force push yalnız öz branch-ında və yalnız `--force-with-lease` ilə.
- Commit-lərə agent və ya AI adı, `Co-Authored-By` sətri əlavə etmə. Commit-lər işi görən şəxsin adı ilə gedir.
- `.env` və açarları commit etmə. Lazım olan dəyişənləri `.env.example`-a yaz.

## Superpowers axını

Layihə Superpowers skill-ləri ilə qurulur. Hər feature bu yolu keçir:

1. **brainstorming** — nə quracağımızı dəqiqləşdir. Nəticə: `docs/superpowers/specs/YYYY-MM-DD-<mövzu>-design.md`.
2. **writing-plans** — spec-dən addım-addım plan. Nəticə: `docs/superpowers/plans/YYYY-MM-DD-<feature>.md`.
3. **using-git-worktrees** — iş ayrıca worktree-də gedir. Qovluq: `.worktrees/` (gitignore-dadır). Worktree-nin branch-ı da yuxarıdakı `<ad>/<mövzu>` formatında olur.
4. **subagent-driven-development** və ya **executing-plans** — planı icra et, **test-driven-development** ilə.
5. **verification-before-completion** — testlər və build keçmədən "hazırdır" demə.
6. **requesting-code-review** — PR-dan əvvəl özünə review.
7. **finishing-a-development-branch** — həmişə 2-ci variantı seç: push et və PR aç. Lokal olaraq `main`-ə merge etmə (1-ci variant), onsuz da push qəbul olunmayacaq.

## Dizayn

Frontend, UI və ya dizayn işi görəndə (səhifə, komponent, tema, landing, dashboard, təqdimat) **design-taste-frontend** skill-ini oxu və ona əməl et.

- Skill yoxdursa əvvəl qur: `npx skills add Leonxlnx/taste-skill`.
- Dizayn qərarları (rəng palitrası, şrift, boşluqlar, künclər) spec-ə yazılır və bütün ekranlarda eyni qalır. Hər kəs öz ekranı üçün ayrıca stil uydurmur.
- Ortaq tema və dizayn tokenləri ortaq fayl sayılır, aşağıdakı qayda onlara da aiddir.

## Toqquşmamaq üçün

Üç nəfər eyni vaxtda işləyirik, ona görə:

- **Hər feature-un bir sahibi var.** Spec və plan faylının başına sahibin adını yaz. Başqasının spec və ya plan faylını dəyişmə; ehtiyac varsa öz faylını yarat və ya sahibinə de.
- **İşə başlayanda draft PR aç** (`gh pr create --draft --fill`). Belə hamı kimin nə üzərində işlədiyini görür.
- **Ortaq fayllara ehtiyatla toxun.** Bunlar: `package.json` və lock faylları, DB sxemi və miqrasiyalar, ortaq tiplər, routing, qlobal stil və tema, konfiqurasiya, bu fayl. Belə dəyişikliyi ayrıca kiçik PR-la et və komandaya xəbər ver.
- **Lock faylında konflikt** olarsa əl ilə birləşdirmə. `main`-in versiyasını götür, sonra paket menecerini yenidən işə sal.
- **Arxitekturaya toxunan spec** (layihə skeleti, DB, auth, API forması) əvvəl `main`-ə düşür, sonra hamı onun üzərində işləyir.
- **PR-ları kiçik saxla.** Bir PR, bir iş. Böyük branch saatlarla açıq qaldıqca konflikt artır.
- Asılılıq əlavə etsən, PR təsvirində nə üçün lazım olduğunu yaz.
