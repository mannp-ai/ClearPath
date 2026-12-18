---
name: ClearPath Design System
description: Current UI foundation. Checked against the live site (www.clearpath.cv) and frontend/src/app/globals.css on 2026-12-18. If they disagree, globals.css wins.
colors:
  brand: '#0f3d32'
  brand-hover: '#0a2e25'
  brand-active: '#07221b'
  accent-lime: '#d8f2a7'
  accent-lime-hover: '#e8f9c8'
  brand-faint: '#eef8dc'
  brand-border: '#c4e58f'
  canvas: '#fafbf9'
  panel: '#eef0ec'
  card: '#ffffff'
  warm: '#f3efe7'
  border: '#e5e8ee'
  border-control: '#cfd4dc'
  border-field: '#8b95a1'
  text-primary: '#0b0f1a'
  text-secondary: '#2b3140'
  text-muted: '#55606e'
  text-subtle: '#667085'
  positive: '#0f6b53'
  positive-surface: '#ecfdf5'
  positive-border: '#a7f3d0'
  warning: '#6b4300'
  warning-surface: '#fffbeb'
  warning-border: '#f2d58a'
  error: '#b91c1c'
  error-surface: '#fef2f2'
  error-border: '#fecaca'
  info: '#2563a8'
  info-surface: '#eaf1fa'
  on-dark-text: '#d5ded9'
  on-dark-muted: '#c9d8d1'
typography:
  heading:
    fontFamily: Bricolage Grotesque
    fontWeight: '600'
    letterSpacing: -0.03em
    note: Loaded from Google at build time by next/font; exposed as --font-head and --font-editorial.
  interface:
    fontFamily: Geist
    note: Self-hosted from /public/fonts. Body, forms, tables and figures.
  mono:
    fontFamily: Geist Mono
    note: Self-hosted. Code and fixed-width figures only.
  page-title:
    fontSize: 1.75rem
    lineHeight: 1.2
    fontWeight: '600'
    letterSpacing: -0.02em
  body:
    lineHeight: 1.6
rounded:
  control: 0.5rem
  card: 0.75rem
  pill: 9999px
sizing:
  touch-target: 2.75rem
  sidebar: 15rem
  content-max: 72rem
---

# ClearPath design system

This file describes the interface as it is built today. The source of truth is `frontend/src/app/globals.css` (tokens and `cp-*` classes) and `frontend/src/app/layout.tsx` (fonts). Reuse the `cp-*` classes; do not restyle components one by one.

## Brand and feel

ClearPath is a student-loan repayment and refinancing modeller. It should feel calm, plain and trustworthy for borrowers who are anxious about money. It gives estimates, not advice, and never looks like a lender.

- Deep forest green carries the brand; a light lime marks the single main action or highlight.
- A warm off-white canvas, white cards and thin borders. No heavy shadows.
- Short, plain copy. Numbers are the hero, so keep them large and aligned.
- Everything is free for students and graduates. The design shows no paywall, upgrade prompt or sponsor claim.

## Colour

| Role | Value | Use |
|---|---|---|
| Brand green | `#0f3d32` (hover `#0a2e25`) | Primary buttons, links, focus, sidebar, footer, progress fill |
| Lime accent | `#d8f2a7` (hover `#e8f9c8`) | Main action on a dark green background, highlights, selection |
| Canvas | `#fafbf9` | Page background |
| Panel | `#eef0ec` | Inactive bands, skeletons, subtle borders |
| Card | `#ffffff` with `#e5e8ee` border | Cards, tables, inputs |
| Faint green | `#eef8dc` (border `#c4e58f`) | Hover and selected states, gentle emphasis |
| Warm | `#f3efe7` | Occasional warm sections |

Text: `#0b0f1a` for headings and key figures, `#2b3140` for body, `#55606e` for labels and help text (the default muted colour; passes AA on the canvas), `#667085` only for large or non-essential text.

Status colours always pair a text colour with its surface and border, and always come with words or an icon, never colour alone:
- **Positive** `#0f6b53` on `#ecfdf5`, border `#a7f3d0`: interest saved, paid off, success.
- **Warning** `#6b4300` on `#fffbeb` (or `#fff3d6`), border `#f2d58a` or `#fde68a`: risk, check this. Orange tints `#fff7ed` with border `#fed7aa` appear for softer cautions.
- **Error** `#b91c1c` on `#fef2f2`, border `#fecaca`: failures and blocked actions (for example mixed currencies).
- **Info** `#2563a8` on `#eaf1fa`: neutral notes.

## Typography

- **Headings:** Bricolage Grotesque, weight 600, tight tracking (`-0.03em`), balanced wrapping. Use the `font-head` class. `font-editorial` is the same face for large display lines; it keeps the same weight as other headings.
- **Interface:** Geist for body, labels, forms and tables. Geist Mono is for code only.
- **Figures:** use `tabular-nums` for money, rates and dates so columns line up.
- **Page title:** `.cp-masthead` gives the h1 (1.75rem, 600) and a muted line under it.
- Body line height is 1.6. Paragraphs use `text-wrap: pretty`.

## Layout

- **Public header:** sticky, 4rem (`h-16`) tall, solid brand green with a faint white bottom border. The logo mark (two stacked chevrons) and "ClearPath" are white on the left. From 1024px the links (Home, About, Product, Learn, Calculator, Contact) sit on the right in `#d5ded9`, turn white on hover, and the current page is lime `#d8f2a7` and underlined. Below 1024px they collapse into a menu button. Each link is at least 2.75rem tall.
- **Public pages:** content in a container up to `max-w-6xl` (72rem) with `px-4` on phones and `px-6` from `sm`. Reading text uses narrower widths (`max-w-2xl` to `max-w-4xl`, forms `max-w-md`). The footer is dark green (`cp-site-footer`) with `#c9d8d1` text, a large oversized logo mark at 7% opacity in the corner and the line "Clarity for what's next." in Bricolage.
- **Landing page rhythm:** a dark green hero with `cp-lines` and white text, then warm `#f3efe7` and white sections with 4rem to 5rem vertical padding, and a dark green closing band with `cp-lines` and a centred lime button.
- **Signed-in app** (taken from the code; these screens need a login, so I could not view them on the live site): a fixed dark green sidebar (`cp-sidebar`, 15rem wide) from 1024px up. The body gets 15rem of left padding and the footer is hidden. On smaller screens the sidebar becomes a menu button.
- **Sidebar order:** four everyday links (Home, My loans, My plan, Learn), then "More tools", then Settings and, for staff, Admin or Content. Modules set aside for now (planner, windfall, programs, actions) are hidden by `frontend/src/middleware.ts`.
- Use a skip link at the top of every page that jumps to `#main-content`.

## Shape and depth

- Controls (buttons, inputs, selects): `0.5rem` radius.
- Cards and grouped figures: `0.75rem` radius, 1px `#e5e8ee` border, no shadow.
- Large panels on the landing page (the sample-loans demo, feature panels): `rounded-2xl` (1rem).
- Pills (badges, tags): fully rounded.
- Depth comes from the border and the canvas, card and panel steps. Buttons carry only a faint `0 1px 2px` shadow.
- `.cp-stats` joins a row of key figures into one ruled band. `.cp-lines` is the soft ruled-curve graphic on dark green.

## Components (use the classes)

- **Card:** `.cp-card`.
- **Input:** `.cp-input`. 2.75rem tall, 1px `#8b95a1` border, 1rem text. On focus the border turns brand green with a soft 3px ring.
- **Primary button:** `.cp-btn-primary`. Brand green, white text, hover `#0a2e25`.
- **Lime button:** `.cp-btn-lime`. Only on dark green backgrounds.
- **Secondary button:** `.cp-btn-secondary`. White, `#cfd4dc` border, hover `#eef8dc`.
- **Progress:** `.cp-progress`. A 0.5rem rounded bar with a green fill and a light track, so zero does not look full.
- **Loading:** `.skeleton` with the shimmer, sized like the content it replaces.
- **Tables and lists:** white card, thin row dividers, figures right-aligned in tabular numerals.
- **Errors and notices:** a bordered box in the matching status colours, with text that says what to do next.

## Motion

- Hover and focus changes take about 150ms. Pressed buttons shrink to 0.98 for 120ms.
- One entrance moment on the landing page (`cp-rise`, `cp-draw`). Elsewhere, motion only answers something the person did (opening a section, pressing a button).
- `prefers-reduced-motion: reduce` turns all animation and transforms off. Keep that block.

## Accessibility (WCAG 2.2 AA)

- Every field has a visible label. Errors are written as text, not colour alone.
- Focus is always visible: a 2px brand-green outline with a 2px offset, or the white and green double ring on buttons.
- Targets are at least 24px everywhere. Buttons and inputs are 2.75rem (44px) tall, and on touch screens every button, select and summary is at least 44px.
- Inputs are 16px on touch screens, so iPhones do not zoom on focus.
- Text contrast is at least 4.5:1 (3:1 for large text and UI edges).

## Currency display

Currency is display metadata only. Each loan keeps its own `currency`, and a user preference never converts or relabels it. Use the helpers in `frontend/src/lib/currency.ts` for formatting. Mixed-currency portfolios are blocked in the UI with a plain explanation (the API answers 422).

## When you change the design

1. Change the token or `cp-*` class in `globals.css` first, then update this file in the same change.
2. Check contrast and keyboard focus on the page you touched.
3. Do not add a new colour, font or component style if one above already does the job.
