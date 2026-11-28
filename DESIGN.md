# Frontend Interface Design Spec

Target design specification for `www.pohvii.cloud` — a bilingual (`en`/`zh`), dual-theme (light & dark), mobile-first personal site and technical blog.

## 1. Layout and information

- **No boxes inside boxes**: no nested cards and no extra decorative dividers (avoid wrapping peer items in multiple layers of borders or scattered horizontal rules).
- **No UI filler**: no marketing taglines, decorative subtitles, eyebrow labels, or explanatory interface text. For blog content, keep only essential content metadata (article excerpts, publish/updated dates, reading time, and `#tags`) in a minimal, unembellished form.
- **Hierarchy through space**: separate levels of content with alignment and spacing, not with boxes or text that explains the interface.
- **Mobile-first reading measure**: collapse cleanly to a single column on mobile, maintain a comfortable reading width (`65ch`–`76ch`) for long-form MDX articles alongside an optional desktop TOC, and ensure layouts hold cleanly in both English (`en`) and Chinese (`zh`).

## 2. Visuals, color and whitespace

- **Overall reference**: the minimal style of Apple's website — calm, restrained, high-craft editorial typography over neutral surfaces.
- **Color ratio & dual theme**: 90% of the area in neutral black, white, and gray (including subtle neutral hairline borders); at most 10% in one restrained accent color (tuned for WCAG AA contrast in both light and dark modes) that marks primary actions, active states, or key links.
  - Define all colors as semantic CSS variables in `app/globals.css` and keep `public/giscus/light.css` and `public/giscus/dark.css` synchronized.
  - Exception: syntax highlighting (Shiki), diffs (`@pierre/diffs`), and diagrams (`Mermaid`) may use muted semantic/syntax colors strictly within their own containers.
- **No visual noise**: no gradients, saturated border colors, neon colors, or cards with heavy/complex shadows.
- **Weight and contrast hierarchy**: headings are bolder and higher-contrast; body and metadata are lighter and softer (darker headings on light surfaces, brighter headings on dark surfaces).
- **More whitespace**: set editorial section padding and margins to ~1.5× a typical page and leave space empty rather than filling it, while keeping dense technical widgets (code blocks, diffs, tables, desktop TOC) compact enough to scan comfortably.

## 3. Type, grid and icons

- **Font**: use `Geist` (`next/font/google`) everywhere for UI, headings, and prose, paired with `Geist Mono` exclusively for inline code, fenced code blocks, and diffs, plus clean system CJK fallbacks (`PingFang SC`, `Hiragino Sans GB`, `Noto Sans SC`, sans-serif) for Chinese (`zh`) content.
- **Size and weight**: anchor root `html` at `16px`.
  - Body text: `16px` for long-form prose (`line-height: 1.65`–`1.7`) and `14px` for UI copy, excerpts, and metadata, at regular (`400`) or medium (`500`) weight (`13px`–`14px` for code/diffs).
  - Headings: bold (`600` or `700`) with tight tracking — component/card/section headings start at `18px`, scaling up cleanly (`24px`–`48px` responsive) for article and page `h1`–`h2` hierarchy.
- **Text color** (via semantic tokens):
  - **Light**: primary `#181818`, secondary `#6A6A6A` (on `#FFFFFF` / `#F5F5F7` surfaces).
  - **Dark**: primary `#F5F5F7`, secondary `#A1A1A6` (on `#0A0A0A`–`#1C1C1E` neutral surfaces).
- **Spacing grid**: every spacing value is a whole multiple of `4px`, with no exceptions (anchored on `1rem = 16px` so integer Tailwind spacing utilities map strictly to `4px` increments).
- **Corner radius**: between `8px` and `40px` by component size and level (`8px`–`12px` for buttons, inputs, tags, and menu items; `12px`–`20px` for cards, code blocks, diffs, diagrams, and media; `24px`–`40px` for large dialogs/sheets). Narrow exceptions: `4px` for inline prose `<code>` spans, and `rounded-full` for circular floating icon buttons.
- **Icons**: use the Reicon icon library (`reicon-react`, https://reicon.dev/docs) for UI icons — icon glyph `18px`, stroke width `1.5px`, inside a transparent `24px × 24px` frame. Retain `simple-icons` only for code-block language marks and minimal brand SVGs for social links.

## 4. Interaction and navigation

- **Show controls by intent**: hide secondary action buttons by default (e.g., code/diagram copy and zoom tools, search clear/suggestions, `BackToTop`); reveal them on hover, focus-within, scroll, or active input. On touch viewports without hover, keep essential secondary actions reachable via tap or visible minimal triggers.
- **Navigation & menus**: keep top-level navigation flat and minimal. Use Radix UI primitives for dropdowns and sheets. If desktop multi-level menus are ever introduced, combine an open delay, a close delay, and a safe triangle (or Radix's built-in safe-polygon handling): while the pointer travels inside the triangle formed by the current pointer position and the top/bottom corners of submenu B, keep submenu B open and hold off switching to items it passes over.
- **Scrolling & motion**: keep native wheel scrolling intact; use `Lenis` only for programmatic smooth scrolls (TOC anchors, comments jump, `BackToTop`) with proper sticky-header `scroll-margin-top` clearance. Keep transitions brief and subtle, preserve the `View Transitions API` theme toggle where supported, and respect `prefers-reduced-motion: reduce`.

## 5. Render acceptance

- The browser's real rendered result is the standard, not the values computed from code. After writing code, check alignment, line wrapping, whitespace, contrast, and overlap in the real page.
- Verify across **both themes** (light and dark), **both locales** (`en` and `zh`, checking CJK/Latin line wrapping), and **mobile + desktop viewports**, including horizontal overflow on code blocks, diffs, tables, and diagrams. Run `pnpm run test:e2e` when changes affect layout, navigation, scrolling, or interactive behavior.
