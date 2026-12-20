---
name: Zehin
description: A quiet document workspace for learning from your own material, with every state backed by your own answers.
colors:
  page-light: "#ffffff"
  sidebar-light: "#f7f6f3"
  hover-light: "#efefed"
  line-light: "#e9e9e7"
  text-light: "#37352f"
  muted-light: "#696863"
  page-dark: "#191919"
  sidebar-dark: "#202020"
  hover-dark: "#2c2c2c"
  line-dark: "#2f2f2f"
  text-dark: "#d4d4d4"
  muted-dark: "#9b9b9b"
  accent: "#2383e2"
  accent-fill: "#1f74c9"
  accent-text: "#ffffff"
  link-light: "#2383e2"
  link-dark: "#529cca"
  independent-light: "#9065b0"
  independent-dark: "#9d68d3"
  assisted-light: "#448361"
  assisted-dark: "#4dab6f"
  review-light: "#ad7c28"
  review-dark: "#c19138"
  wrong-light: "#d44c47"
  wrong-dark: "#df5452"
  active-light: "#337ea9"
  active-dark: "#5b9fd0"
  untested-light: "#787774"
  untested-dark: "#9b9b9b"
  independent-soft-light: "#f6f3f9"
  independent-soft-dark: "#3c2d49"
  assisted-soft-light: "#edf3ec"
  assisted-soft-dark: "#243d30"
  review-soft-light: "#fbf3db"
  review-soft-dark: "#4a3b1a"
  wrong-soft-light: "#fdebec"
  wrong-soft-dark: "#522e2a"
  active-soft-light: "#e7f3f8"
  active-soft-dark: "#1f3a4b"
  untested-soft-light: "#f1f1ef"
  untested-soft-dark: "#2f2f2f"
typography:
  page-title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  heading-1:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  heading-2:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  heading-3:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.45
  reading:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "26px"
  ui:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  ui-strong:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "18px"
  caption:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
  section-label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "24px"
  space-6: "32px"
  space-7: "48px"
  space-8: "64px"
components:
  button-primary:
    backgroundColor: "{colors.accent-fill}"
    textColor: "{colors.accent-text}"
    typography: "{typography.ui-strong}"
    rounded: "{rounded.sm}"
    height: "32px"
    padding: "0 12px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.text-light}"
    typography: "{typography.ui-strong}"
    rounded: "{rounded.sm}"
    height: "32px"
    padding: "0 12px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.muted-light}"
    typography: "{typography.ui-strong}"
    rounded: "{rounded.sm}"
    height: "32px"
    padding: "0 12px"
  icon-button:
    rounded: "{rounded.sm}"
    size: "28px"
  sidebar:
    backgroundColor: "{colors.sidebar-light}"
    textColor: "{colors.muted-light}"
    width: "240px"
  sidebar-row:
    textColor: "{colors.muted-light}"
    typography: "{typography.ui-strong}"
    rounded: "{rounded.sm}"
    height: "30px"
    padding: "0 8px"
  pill:
    backgroundColor: "{colors.untested-soft-light}"
    textColor: "{colors.text-light}"
    typography: "{typography.ui}"
    rounded: "{rounded.xs}"
    height: "22px"
    padding: "0 6px"
  kbd:
    textColor: "{colors.muted-light}"
    typography: "{typography.mono}"
    rounded: "{rounded.xs}"
    height: "20px"
    padding: "0 5px"
  option-row:
    textColor: "{colors.text-light}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    height: "40px"
    padding: "7px 10px"
  command-palette:
    backgroundColor: "{colors.page-light}"
    textColor: "{colors.text-light}"
    rounded: "{rounded.lg}"
    width: "640px"
  zoom-bar:
    backgroundColor: "{colors.page-light}"
    rounded: "{rounded.md}"
    height: "32px"
---

# Design System: Zehin

## Overview

**Creative North Star: "The Quiet Page"**

Zehin is a workspace where the lesson is a document. The learner reads, thinks and answers on a calm page, and everything else (sidebar, panels, maps, settings) sits around it and stays quiet until needed. The visual language follows the Notion desktop workspace: flat surfaces separated by hairlines, a single blue accent, sentence-case labels, and color reserved for learning state. Notion's logo, emoji page icons and example data are not copied.

The interface carries no decoration. Surfaces are flat, depth comes from a one-pixel line, and shadows appear only on layers that float above the page. Color has one job: saying what the learner knows. Everything that is not a state is neutral gray on a white or charcoal page. The six theme colors are user-editable, so every other color derives from them and nothing assumes a particular palette.

The app follows macOS light or dark by default. Lesson text is mostly Azerbaijani and labels mostly Turkish, so type must render ə, ı, ş, ğ, ç, ö and ü cleanly at every size.

**Key Characteristics:**
- Document first: a centered reading column (720px by default) with a title, a property block and content blocks.
- Flat and hairline-bound: no gradients, glass, glow, decorative shadows or nested cards.
- One accent (blue) for focus, selection, links and the one primary action per region.
- Learning state is color plus icon, never color alone.
- Icons are Lucide only, 1.5px stroke, never below 16px. No emojis anywhere.
- Inter for everything readable; JetBrains Mono only for code, keyboard hints and example values.

## Colors

A neutral paper-and-charcoal base with one blue accent, and a small set of state colors that carry all of the meaning.

The six theme colors are set by `app/theme.ts` and exposed as `--bg`, `--card`, `--hover`, `--line`, `--text` and `--muted`. The built-in presets "Koyu" (dark) and "Açık tema" (light) are the first two entries; "follow macOS" picks them. Nine more presets (Gece, Grafit, OLED, Orman, Bordo, Toprak, Kar, Parşömen, Yüksek karşıtlık) reuse the same roles. Users can override each of the six colors with a hex value.

### Neutral

| Role | Token | Light | Dark |
|---|---|---|---|
| Page canvas (main column, dialogs, side peek) | `--bg` | #ffffff | #191919 |
| Sidebar and secondary surfaces | `--card` | #f7f6f3 | #202020 |
| Hover and pressed fill | `--hover` | #efefed | #2c2c2c |
| Hairlines and input borders | `--line` | #e9e9e7 | #2f2f2f |
| Primary text | `--text` | #37352f | #d4d4d4 |
| Secondary text, resting icons | `--muted` | #696863 | #9b9b9b |

Derived from the six, so overrides flow through: `--title` (text mixed 12% toward black in light, equal to text in dark), `--faint` (muted 70% over bg; disabled text and resting decorative icons only), `--line-strong` (line 70% toward text; graph edges and the switch track), `--fill` (text 4% over bg; callout and code background), `--selected` (accent 14% over bg).

### Primary

- **Notion Blue** (#2383e2, `--accent`): focus ring, selected borders, links in light mode, the switch "on" track, the selected node ring. Not for text on white: it reaches only 3.88:1.
- **Action Blue** (#1f74c9, `--accent-fill`): the fill of the primary button. White text on it is 4.77:1. Hover is 8% darker. Disabled becomes a neutral fill (`--accent-disabled`), not a faded blue.
- **Link** (`--link`): #2383e2 in light, #529cca in dark.
- **Selection** (`--selection`): rgba(35, 131, 226, 0.28) in light, 0.45 in dark.

### State colors

Each state has a soft background for pills and callouts, a strong color for icons, rings and graph fills, and a text variant for small text on the page. Text placed on a soft background is always `--text`. Set `data-tone="<name>"` on an element to receive `--tone` and `--tone-strong`.

| State | Meaning | Icon (Lucide) | Soft light / dark | Strong light / dark |
|---|---|---|---|---|
| Independent (purple) | Solved without help, transfer confirmed | `badge-check` | #f6f3f9 / #3c2d49 | #9065b0 / #9d68d3 |
| Assisted (green) | Applied correctly with help or after review | `circle-check` | #edf3ec / #243d30 | #448361 / #4dab6f |
| Review (yellow) | Needs another look, low confidence | `circle-alert` | #fbf3db / #4a3b1a | #ad7c28 / #c19138 |
| Wrong (red) | Wrong answer or misconception | `circle-x` | #fdebec / #522e2a | #d44c47 / #df5452 |
| Active (blue) | The current topic | `circle-dot` | #e7f3f8 / #1f3a4b | #337ea9 / #5b9fd0 |
| Recalled (blue) | Remembered from an earlier lesson | `history` | blue | blue, muted |
| Untested (gray) | Not checked yet | `circle` | #f1f1ef / #2f2f2f | #787774 / #9b9b9b |

Small state text (`--st-*-text`) darkens in light mode so it reaches 4.5:1 on both `--bg` and `--card`: red #be3d38, purple #7f56a1, green #3b7356, yellow #8a5d10, blue #2b6f97. In dark mode it is #e97471, #ab82db, #4dab6f, #c19138, #5b9fd0.

Orange (#d9730d / #c06509 light), brown and pink exist as spare tones. Orange is for warnings and used hints; brown is for source accents. They never stand in for a learning state.

Lecture groups in graphs use warm neutral tints (`--cluster-0` to `--cluster-7`, mixes of gray and brown), so hue on a map always means a learning state and never a lecture.

### Named Rules

**The State-Only Color Rule.** Outside the accent, hue appears only when it states what the learner knows. If a color does not map to a row in the state table, it is gray.

**The Icon-Plus-Color Rule.** A state is always shown as its icon (or a text label) together with its color, so it survives color-blindness and grayscale.

**The Derived-Not-Hardcoded Rule.** Surfaces, lines and text come from the six theme variables. A new component never introduces its own gray.

## Typography

**UI and reading font:** Inter (self-hosted, variable weight 100 to 900, latin and latin-ext, with italic), falling back to -apple-system, BlinkMacSystemFont, Helvetica Neue, Arial, sans-serif.
**Code font:** JetBrains Mono (self-hosted, weights 100 to 800), falling back to ui-monospace, Menlo, monospace.
**Optional reading fonts:** CMU Serif, JetBrains Mono and the system stack are selectable in preferences. The default is Inter and serif titles are off.

Inter keeps the page neutral and covers every Azerbaijani and Turkish letter. JetBrains Mono is reserved: code blocks, inline code, `kbd` shortcut hints, and numbers in example tables. Never use mono for labels, headings or decoration. Ligatures are off unless the user turns them on for code. Numbers that change (progress, percentages, zoom, table figures) use tabular numerals.

### Hierarchy

- **Page title** (700, 40px, 1.15, -0.02em, `--title`): lesson, atlas and home titles. Drops to 32px under 900px window width.
- **Heading 1** (600, 30px, 1.25, -0.015em): phase headings inside a lesson.
- **Heading 2** (600, 24px, 1.3, -0.01em): side peek title.
- **Heading 3** (600, 18px, 1.45): question stems. More space above a heading than below.
- **Reading** (400, `--read-size` 16px default, `--read-line` 26px): lesson body. Size is user-set from 12 to 24px; line height is about 1.6 times size.
- **UI** (400, 14px, 20px): list text, table cells, property values.
- **UI strong** (500, 14px, 18px): buttons, sidebar rows, menu rows, tab labels.
- **Caption** (400, 12px, 16px, `--muted`): metadata and legends.
- **Section label** (500, 12px, 16px, `--muted`): sidebar groups, menu groups, command groups. Sentence case, no tracking, never uppercase.
- **Code and kbd** (JetBrains Mono, 12 to 13px): code blocks 13px, kbd 12px.

### Named Rules

**The Sentence-Case Rule.** No uppercase tracked eyebrow labels above headings. Labels read like words.

**The Reserved Mono Rule.** Monospace means code, a key, or a value in an example. Anything else is Inter.

## Layout

A fixed-width sidebar, a 44px top bar, a centered page, and optional right-side panels. Density is calm: long reading sessions need air around the text.

- **Sidebar:** 240px (`--sidebar-w`), `--card` background, 1px right hairline. It collapses; below the narrow breakpoint it overlays.
- **Top bar:** 44px (`--bar-h`), no border at rest. A 1px hairline appears when the page scrolls (driven by a scroll timeline on the page scroller).
- **Lesson column:** centered, `--lesson-width` 720px by default (user range 560 to 1040px), generous horizontal padding on wide windows, 24px minimum at narrow widths. About 64px of top padding under the bar.
- **Right panel:** Plan, Yan soru and Araçlar; docked with a left hairline or floating; user-resizable (280 to 560px).
- **Side peek:** 420px (min 360, max 40vw), docked at the right on selection; slides in 16px over 180ms.
- **Spacing scale:** 4, 8, 12, 16, 24, 32, 48, 64 (`--space-1` to `--space-8`). Inside a lesson: 4px between lines of one block, 12px between sibling blocks of the same kind, 24px when the block kind changes, 40 to 48px around phase breaks.
- **Property block:** rows of 32px, a 160px label column (icon plus muted label) and a value column.
- **Breakpoints in use:** 1279px, 1099px, 1060px, 900px, 880px, 860px, 740px (action labels collapse to icons first, then panels reflow). The window must remain usable down to about 760px.

## Elevation & Depth

Flat by default. Hierarchy comes from tonal layering (page, sidebar, fill) and one-pixel hairlines. A shadow means a layer floats above the page.

### Shadow Vocabulary

- **`--shadow-menu`** (floating toolbars, menus, popovers, toasts, the slider knob): `0 0 0 1px color-mix(in srgb, var(--text) 8%, transparent), 0 3px 6px rgba(15,15,15,0.08), 0 9px 24px rgba(15,15,15,0.12)` in light; the same geometry with rgba(0,0,0,0.4) and 0.5 in dark.
- **`--shadow-dialog`** (settings dialog, command palette, floating right panel, overlay sidebar, overlay peek): `0 0 0 1px color-mix(in srgb, var(--text) 8%, transparent), 0 12px 32px rgba(15,15,15,0.16), 0 32px 64px rgba(15,15,15,0.12)` in light; rgba(0,0,0,0.4) and 0.5 in dark.
- **Backdrop** (`--backdrop`): rgba(15,15,15,0.4) light, rgba(0,0,0,0.6) dark. No blur.

Both shadows include a 1px ring, so floating layers need no extra border.

### Named Rules

**The Floating-Only Rule.** If it does not float, it has no shadow. Docked panels, cards in the page, callouts and tables use a hairline or a tint.

### Motion

Motion is short and functional; nothing animates for decoration.

- **Hover and press fills:** 80ms ease-out (buttons, option rows, menu items).
- **Chevrons and graph state changes:** 120ms ease-out (toggle chevron rotating 90 degrees, edges, node rings, switch).
- **Side peek:** 180ms slide of 16px with fade.
- **Map camera:** 240ms with `--ease-out` (cubic-bezier(0.16, 1, 0.3, 1)), only when reduced motion is not requested.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, all animation and transition are disabled and the top-bar hairline is shown statically.

## Shapes

Small, consistent radii and hairline borders. Nothing is rounder than 12px except dots and avatars.

- **4px** (`--radius-xs`): pills, kbd, chips, inline code.
- **6px** (`--radius-sm`): buttons, inputs, rows, menu items, option rows, callouts.
- **8px** (`--radius-md`): floating toolbars, the zoom bar, textareas, popovers.
- **12px** (`--radius-lg`): dialogs, command palette, floating panels.
- **Circles:** graph nodes, avatars, state dots.
- **Borders:** 1px `--line`. Selected state is a fill (`--selected`), not a border. There is never a one-sided colored bar on a rounded box.

## Components

### Iconography

Lucide only, through the single `Icon` helper in `app/workspace.tsx`. Stroke width is always 1.5 and strokes keep their width when scaled (non-scaling stroke on map lines). Size is 16px by default and never below 16; 18px in the top bar and command field, 20px for larger affordances. Resting icons are `--muted`; state icons take the state's strong color. No emoji, no unicode glyph standing in for an icon, no icon fonts.

### Brand mark

Two marks, both from the official artwork and both drawn in `--title`: the handwritten Zehin wordmark (`app/wordmark-paths.ts`) and the handwritten Z of the app icon (`build/Zehin.icon`). Home opens with the wordmark, 48px tall on the column's left edge and 16px above the page title. The sidebar's top row shows the Z on a 22px tile (`--text` 8% over `--card`, 4px radius), with a 0.75px outline so it matches the 1.5px icon weight. The marks are static images: no drawing, fading or other motion, and never wider than the column.

### Sidebar

A quiet navigation column on `--card`. Rows are 30px with an 8px side padding, 8px between icon and label, `--muted` at rest and `--text` on the active row (`aria-current="page"`, `--hover` fill). The top row is the workspace mark and name with a collapse button that appears on hover or focus. Primary rows: search, home, new goal, new practice. Below, session groups (Devam eden, Tamamlanan, Eski kayıtlar) with 12px muted labels. A session row may carry a 12px muted second line and a small state icon on the right. Settings sits at the bottom with its shortcut as a mono hint.

### Document lesson

A Notion-style page: page title, a property block (source, page, progress, day, each as icon plus muted label and a value), then phases. Phase headings use Heading 1, with a 1px hairline and generous space between phases, never a box.

- **Source excerpt:** a callout on `--fill`, 6px radius, a quote or book icon in a 28px column, a 14px/600 title line, and body at reading size. No side bar.
- **Feedback:** a callout tinted with the state soft background (yellow review, red wrong, green assisted, purple independent), the state icon in its strong color, 14px/600 title, `--text` body.
- **Guidance line:** 14px muted paragraph with a small inline icon.
- **Question:** the stem is Heading 3. Options are rows (40px minimum, 6px radius, no border): `--hover` on hover, `--selected` when chosen, a 20px letter key box (A, B, C, D) so number keys read as shortcuts. The reasoning textarea has a 1px line, 8px radius, 72px minimum height.
- **Earlier questions:** disclosure toggles with a chevron that rotates 90 degrees, content indented 26px.
- **Code:** JetBrains Mono 13px on `--fill`, 6px radius, horizontal scroll.
- **Selection menu (Sor, Alıntıla):** a floating toolbar with icons and labels.

### Buttons

32px high, 12px side padding, 6px radius, 14px/500, 1px `--line` border.

- **Primary:** `--accent-fill` background, white text. One per region. Hover 8% darker. Disabled is a neutral fill with muted text, not faded blue.
- **Secondary (default bare button):** transparent with the 1px line; `--hover` fill on hover.
- **Quiet:** no border, `--muted` text, `--text` on hover. Icon buttons are quiet: 28px square, 24px when small.
- **Destructive:** secondary with red text (`--st-red-text`).
- **Focus:** 2px solid `--accent` outline with 2px offset on `:focus-visible` only. Inputs show an accent border plus a 3px rgba(35,131,226,0.18) ring.
- **Disabled:** 0.45 opacity with a not-allowed cursor (primary uses its neutral disabled fill).

### Tags and badges

- **Pill:** 22px high, 4px radius, 6px side padding, 13px text in `--text` on the state soft background. A state pill carries a 16px icon in the strong color and grows to 24px. Non-state pills are text only.
- **Chip:** an inline mention (a quote, a source page) on `--hover`, 4px radius, 13px text, a muted 16px icon.
- **State dot:** 8px circle, used where an icon will not fit; always beside a label.
- **kbd:** JetBrains Mono 12px, 20px high, 1px line, 4px radius, `--muted`.

### Confidence slider

A row under every question: label (14px, muted) at the left, a 4px track in `--line` with the filled part in `--accent` (no gradient), a 14px knob on `--bg` with a 1px `--line-strong` border and a small menu shadow, and the value at the right as a tabular percentage (14px/500). Fully keyboard-operable with a spoken value text. Answer, confidence and reasoning are stored separately.

### Zoom bar

A floating toolbar shared by every map: zoom out, level, zoom in, fit. 32px high, `--bg`, 8px radius, `--shadow-menu`, 28px quiet icon buttons separated by 1px dividers. The level is a 12px tabular readout; where a reset is offered, it is a button that returns to 100%. Maps that listen to the keyboard use +, - and 0.

### State legend

A short key of learning states: a 16px state icon in its strong color followed by a 12px muted label, 14px between items, wrapping freely. Icon and tone come from one mastery map (`app/mastery.ts`) so every surface agrees. Labels stay with each surface because the copy differs per language.

### Command palette

A centered dialog (640px wide, 12px radius, `--shadow-dialog`, opens near the top). A 48px search field with an 18px icon and a 16px input, then a list of rows grouped by 12px muted labels. Rows are 36px with a muted icon, a label, an optional muted detail, and a mono shortcut at the right; the active row (`aria-selected="true"`) takes `--hover`. Opens with the command shortcut and closes with Esc.

### Preferences

A dialog up to 1100 by 720px (92vw by 88vh), 12px radius, `--shadow-dialog`. Left nav is 240px on `--card` with 12px muted group labels; the content area is on `--bg`. Booleans are switches (30 by 18px, `--line-strong` track off, `--accent` on, 14px white knob, 120ms). Theme presets, six color overrides, theme JSON import and export, reading font, size, column width, serif titles, compact history and code ligatures live here.

### Graph and roadmap

Maps share one set of rules across the atlas, session map, knowledge map and dependency map.

- **Nodes** are circles. An untested concept is a neutral tinted dot. Any other state takes the state strong color as fill with a ring of the same color separated by a 1.5px page-colored gap. State is also shown by icon in lists, legends and detail panels.
- **Selection** is a 2px page gap then a 4px `--accent` ring. Hover scales a node to 1.3 and a hub to 1.12.
- **Edges** are `--line-strong` hairlines at about 0.55 opacity (containment 0.42, related 0.35). Nearby edges of a hovered node become `--text`; others dim to 0.1. Extra prerequisites in the roadmap are dashed (4px dash, 3px gap) and appear only on hover, selection or along the highlighted route.
- **Strokes** keep a constant screen width at any zoom (non-scaling stroke).
- **Lecture groups** are neutral warm tints, never hues. Hubs are labeled 13px/600; concepts 12px/400, with a page-colored text halo so labels stay legible over edges.
- **Knowledge map** is a free, organic network grouped by lecture. **Learning path** is a tree that branches from top to bottom, with a vertical hairline joining 16px state icons.
- **Details** open in the side peek only on selection; nothing opens on hover.
- **Canvas** background is plain `--bg`: no grid, dots, stripes or radial fills.

## Do's and Don'ts

### Do:

- **Do** treat the lesson as a document: Heading 1 for phases, hairlines between them, callouts on `--fill` with a 6px radius.
- **Do** build every surface from `--bg`, `--card`, `--hover`, `--line`, `--text` and `--muted` so presets and overrides work.
- **Do** show state with a Lucide icon and a color together: purple `badge-check`, green `circle-check`, yellow `circle-alert`, red `circle-x`, blue `circle-dot`, gray `circle`.
- **Do** keep exactly one primary button (`--accent-fill`, white text) per region.
- **Do** use Lucide at 1.5px stroke and 16px or larger; 18px in the top bar.
- **Do** keep body text at 4.5:1 or better against both `--bg` and `--card`, and use the `--st-*-text` colors for small colored text.
- **Do** put shadows only on floating layers (`--shadow-menu`, `--shadow-dialog`) and keep backdrops unblurred.
- **Do** use tabular numerals for any number that changes.
- **Do** respect `prefers-reduced-motion` and keep every flow reachable by keyboard with a visible focus ring.

### Don't:

- **Don't** use gradients, glass, backdrop blur, glow, or decorative shadows.
- **Don't** put a card inside a card, or a one-sided colored bar on a rounded box.
- **Don't** use emojis, or unicode glyphs in place of icons.
- **Don't** use uppercase tracked eyebrow labels; labels are sentence case at 12px/500 muted.
- **Don't** use JetBrains Mono for anything but code, keyboard hints and example values.
- **Don't** use #2383e2 as text on white (3.88:1) or white text on anything lighter than #1f74c9 for the primary fill.
- **Don't** use hue for anything but learning state and the accent; lecture groups stay neutral.
- **Don't** carry state by color alone, or show planned features as working ones.
- **Don't** make radii larger than 12px, or shadows heavier than the two tokens above.
