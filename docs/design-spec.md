# Design Specification — Concept A: System Telemetry & Live Sandbox Portfolio

> **Scope:** Design review of `prototype/` (`index.html`, `styles.css`, `src/{main,swarm,projects}.js`), exploration of premium design directions, and production specification + visual assets for Piyush Karnatak's portfolio.
> **Source of Truth:** All identity details, education, leadership scope, tech stack, and project metrics are strictly bounded by [profile-facts.md](./profile-facts.md).
> **Status** — This audit covers checkpoint `07e248e`. The integrated prototype now keeps the selected mobile project above its inline panel and labels token splits as illustrative. The horizontal list in section 4.3 remains an optional redesign. The token board's FPS and tick timings illustrate typography only.

---

## 1. Executive Audit of Existing Prototype

The current zero-dependency prototype establishes a strong architectural core: a live 500-agent `ALife Swarm` canvas with a `32px` spatial hash (`buckets`), real-time `FPS` and `ms/tick` instrumentation, six project-specific interactive micro-demos, and a `Ctrl+K` / `⌘+K` command palette.

### Key Gaps Identified
1. **Typography & Telemetry Legibility (`prototype/styles.css`)**
   - Relies solely on `"Segoe UI", Arial, sans-serif` and `Consolas, "Courier New", monospace`. On Windows, `Segoe UI` at `clamp(76px, 7.7vw, 105px)` with `-0.072em` tracking compresses counters unevenly, while `Consolas` in `.readings` lacks `font-variant-numeric: tabular-nums`, causing subtle horizontal jitter when `#fps` and `#tick` update every `600ms`.
2. **Surface Depth & Ad-Hoc Palette Drift**
   - Twelve un-tokenized hex values appear across `styles.css` (`#0c0d0f`, `#131416`, `#191a1e`, `#35373b`, `#343538`, `#37383b`, `#0e0f11`, `#292b30`, `#301f17`, `#1f1815`, `#a95229`, `#9b5030`, `#281b15`).
   - All six interactive demos share the single `#ff8046` accent without semantic separation between **live/healthy** states, **forecast/2-hop** signals, and **thermal warning** thresholds.
3. **Hero & Credentials Hierarchy (`prototype/index.html`)**
   - The `#home` intro (`43%` column) states only name and a 4-word subtitle (`Software & AI Systems Engineer`), missing a crisp engineering thesis and quick-scan credentials (`B.Tech CSE '27`, `Graphic Era Hill University`, `PBL Team Lead`).
   - The `ALife Swarm` viewport does not clearly distinguish the **browser-side visual simulation** from Piyush's **headless C++17 engine** (`SpatialGrid`, zero runtime heap allocation, SQLite3 WAL).
   - `#about` omits verified stack categorization (`Languages`, `Systems & Backend`, `AI & Data`, `Core CS`) and the verified GPA (`7.71/10.00`) / `PBL Team Lead` 4-member SDLC scope from `profile-facts.md`.
4. **Project Inspector & Mobile Selection Bug (`prototype/src/projects.js`)**
   - On viewports `<= 760px`, clicking a project button calls `detail.scrollIntoView({block: 'nearest'})`, which can scroll the vertical `#catalog` list out of view (flagged in `HANDOFF.md`).
   - Project demos 01–06 are functional proofs-of-concept, but lack explicit **"Interactive Browser Simulation"** vs **"Verified System Evidence"** framing, and Project 06 (`Graph-Based Network Recommender`) renders text-only output rather than a visual graph topology.

---

## 2. Design Directions Explored (Open Decision #1)

Three distinct directions were evaluated against Piyush's verified profile and Concept A's live-telemetry identity:

| Dimension | Direction A *(Recommended)*: **Obsidian Telemetry** | Direction B: **Phosphor Lab** | Direction C: **Dieter Paper** |
| :--- | :--- | :--- | :--- |
| **Visual Reference** | Linear × Teenage Engineering × Raycast | Vercel × DeepMind / AI Research Labs | Braun (Dieter Rams) × Godly Editorial |
| **Canvas & Surface** | Deep Obsidian (`#08090C`) + Slate Panels (`#0F1115`) | Pitch Carbon (`#050608`) + Cold Graphite (`#0D1015`) | Warm Alabaster (`#F5F4F0`) + Dark Instrument Insets (`#0E1013`) |
| **Primary Accent** | Signal Amber (`#FF7A3D`) | Electric Cyan (`#38BDF8`) | International Orange (`#E8551E`) |
| **Secondary Accents** | Telemetry Mint (`#3EE8A5`), Phosphor Cyan (`#52C4FF`) | Neural Violet (`#A78BFA`), Emerald (`#34D399`) | Signal Green (`#16A34A`), Ink Slate (`#334155`) |
| **Font Pairing** | `Space Grotesk` (Display) + `Inter` (Body) + `JetBrains Mono` | `Geist` + `IBM Plex Mono` | `Space Grotesk` + `Inter` + `JetBrains Mono` |
| **Brand Fit** | Preserves and elevates Concept A's amber swarm signature; feels like an authentic C++/AI systems workbench | Strong AI/LLM tone, but blends into common cyan-on-black dev templates and drops the amber swarm DNA | Unmistakable editorial contrast; great daylight legibility, though dark/light inset boundaries need extra care |

### Recommendation: **Direction A — Obsidian Telemetry**
Direction A directly sharpens the existing amber-on-dark telemetry concept into a flagship instrument aesthetic—eliminating muddy charcoals, adding specular hairlines (`inset 0 1px 0`), introducing semantic mint/cyan telemetry channels, and pairing geometric engineering display type with tabular monospace readouts.

*(See [design-tokens-board.svg](../design/assets/design-tokens-board.svg) for the visual swatch, contrast, and typography specimen sheet.)*

---

## 3. Design System & Tokens (Direction A: Obsidian Telemetry)

### 3.1 Color Palette & Verified WCAG 2.1 Contrast

```css
:root {
  color-scheme: dark;

  /* Surfaces (4-tier elevation hierarchy) */
  --bg-canvas: #08090C;       /* Page void */
  --bg-inset: #0B0D10;        /* Canvas well & demo inner bays */
  --bg-surface: #0F1115;      /* Primary cards, console shell, rail */
  --bg-elevated: #161920;     /* Interactive controls, hover/active states */
  --bg-overlay: rgba(15, 17, 21, 0.86); /* Sticky translucent header & dialog */

  /* Hairlines & Specular Edges */
  --border-subtle: rgba(255, 255, 255, 0.06);
  --border-default: rgba(255, 255, 255, 0.10);
  --border-strong: rgba(255, 255, 255, 0.18);
  --border-specular: rgba(255, 255, 255, 0.05); /* Top inner highlight */

  /* Typography Ink */
  --text-primary: #F3F4F6;    /* 18.09:1 on --bg-canvas (AAA) */
  --text-secondary: #B8BDC7;  /* 10.56:1 on --bg-canvas (AAA) */
  --text-muted: #8B93A1;      /* 6.43:1 on --bg-canvas, 6.11:1 on --bg-surface (AA+) */

  /* Primary Signal Accent (Amber) */
  --accent: #FF7A3D;          /* 7.29:1 on --bg-surface (AAA) */
  --accent-hover: #FF9461;    /* 8.09:1 on --bg-elevated (AAA) */
  --accent-ink: #1A0D07;      /* 7.34:1 on --accent (AAA) */
  --accent-soft: rgba(255, 122, 61, 0.12);
  --accent-border: rgba(255, 122, 61, 0.44);
  --accent-chip-bg: #382016;
  --accent-chip-fg: #FFC4A5;  /* 9.88:1 on #382016 (AAA) */

  /* Semantic Telemetry Channels */
  --telemetry-live: #3EE8A5;  /* 11.96:1 on --bg-surface — Live dot, food ripple, WAL commit */
  --telemetry-cyan: #52C4FF;  /* 9.63:1 on --bg-surface — 2-hop graph links, forecast series */
  --telemetry-warn: #FBBF24;  /* 11.32:1 on --bg-surface — Thermal caution band */
  --telemetry-crit: #F87171;  /* 6.83:1 on --bg-surface — Thermal throttle / negative SHAP */
}
```

### 3.2 Typography System

- **Font Stacks (Self-hosted WOFF2 recommended in production; system fallbacks preserved):**
  - `--font-display`: `"Space Grotesk", "Inter", "Segoe UI", system-ui, sans-serif`
  - `--font-sans`: `"Inter", "Segoe UI", system-ui, -apple-system, sans-serif`
  - `--font-mono`: `"JetBrains Mono", "Cascadia Code", Consolas, "Courier New", monospace`

| Role | Font & Weight | Size (`clamp`) | Line Height | Letter Spacing | Special Rules |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Display (`h1`)** | Display `600` | `clamp(2.75rem, 6.2vw, 5.25rem)` | `0.95` | `-0.045em` | Balance wrap; accent `.` period |
| **Section Heading (`h2`)** | Display `600` | `clamp(1.5rem, 2.6vw, 2.125rem)` | `1.18` | `-0.03em` | Prefixed by `//` in `--accent` mono |
| **Project Title (`h3`)** | Display `600` | `clamp(1.375rem, 2vw, 1.75rem)` | `1.22` | `-0.025em` | Single clean line where possible |
| **Body Copy (`p`)** | Sans `400` | `1rem` (`16px`) | `1.68` | `-0.005em` | `max-width: 62ch` for reading comfort |
| **Telemetry Readings** | Mono `500` | `0.8125rem` (`13px`) | `1.4` | `0` | `font-variant-numeric: tabular-nums` |
| **Micro Labels / Eyebrows** | Mono `500` | `0.75rem` (`12px`) | `1.3` | `0.09em` | `text-transform: uppercase` |
| **Keycap (`kbd`)** | Mono `500` | `0.75rem` (`12px`) | `1` | `0.02em` | Raised `1px` bottom border shadow |

### 3.3 Spacing, Radii & Elevation
- **Container:** `width: min(1180px, 92%)`, vertical section padding `clamp(48px, 6vw, 88px)`.
- **Radii:** Outer shells (`14px`), nested instrument cards (`10px`), buttons/inputs/chips (`7px`), micro badges (`5px`).
- **Elevation Recipe:** Instead of heavy drop shadows, combine `border: 1px solid var(--border-default)` + `box-shadow: inset 0 1px 0 var(--border-specular), 0 16px 40px rgba(0, 0, 0, 0.35)`.

---

## 4. Visual Hierarchy & Layout Architecture

### 4.1 Sticky Navigation Header
- Height `68px` (`58px` on mobile), `background: var(--bg-overlay)`, `backdrop-filter: blur(12px)`, `border-bottom: 1px solid var(--border-subtle)`.
- Brand lockup uses [brand-mark.svg](../design/assets/brand-mark.svg) (`pk.` terminal chevron + dot) paired with wordmark.
- Active anchor link (`#projects`, `#about`, `#contact`) receives a `2px` bottom `--accent` indicator via IntersectionObserver.
- Command palette button displays `⌘K` (macOS) / `Ctrl K` (Windows/Linux) inside a tactile keycap pill.

### 4.2 Hero Section (`#home`) — `44% / 56%` Asymmetric Grid
- **Left Column (Identity & Thesis):**
  1. **Eyebrow Row:** Location chip (`Uttarakhand, India`) + availability status dot (`B.Tech CSE '27`).
  2. **Display Name:** `Piyush` / `Karnatak.` (`--accent` period).
  3. **Title & Concise Thesis:**
     - `Software & AI Systems Engineer`
     - *"Building deterministic C++17 simulation engines, subword LLM tokenizers, and explainable ML pipelines."*
  4. **Quick-Scan Credential Strip (3 compact mono pills):**
     - `GEHU Bhimtal · 7.71 GPA`
     - `PBL Team Lead`
     - `6 Core Systems`
  5. **Action Row:** Primary CTA (`Explore projects ↓`) + Secondary CTA (`GitHub ↗`).
- **Right Column (`ALife Swarm` Live Telemetry Console):**
  - **Top Bar (`52px`):** Signal icon + `ALife Swarm` + subtle subtitle chip (`Browser Companion · 500 Agents`) + status pill (`Live` in `--telemetry-live` / `Paused` in `--text-muted`).
  - **Viewport (`clamp(300px, 27vw, 390px)`):**
    - Uses [telemetry-backdrop.svg](../design/assets/telemetry-backdrop.svg) (precision dot-grid + corner calibration ticks) layered beneath the `<canvas>`.
    - Interaction hint (`Click to drop food · Arrow keys + Enter`) auto-fades to `0.25` opacity after first pointer/keyboard food drop so it never obscures trails.
  - **Telemetry Strip (`58px`):** `500` agents | `FPS` (`tabular-nums`) | `ms/tick` (`tabular-nums`) | active food count (`0–6`) | Spatial Grid toggle (`#grid`) | Pause/Play (`#pause`).

### 4.3 Project Inspector (`#projects`) — Master-Detail Workbench
- **Desktop (`> 760px`):** `33% / 67%` grid. Left `#catalog` rail lists `01`–`06` with domain icon, project title, date/year, and a `3px` left accent bar on `aria-pressed="true"`.
- **Mobile (`<= 760px`) — Optional horizontal layout**
  - Replace the stacked vertical button list with a **horizontal snap-scrolling tab rail** (`display: flex; overflow-x: auto; scroll-snap-type: x proximity; gap: 8px;`) pinned directly above `#detail`.
  - Selecting a tab centers only the active pill horizontally (`button.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })`) and updates `#detail` in-place without calling `detail.scrollIntoView()`, preventing the catalog from jumping off-screen.
- **Detail Pane (`#detail`) Structure:**
  1. **Meta Header:** `PROJECT / 0X` · Date (`Nov 2026`, etc.) · Domain Badge.
  2. **Title & Stack Chips:** Individual bordered mono pills (`C++17`, `SQLite3 WAL`, `CMake`, `Linux`) instead of slash-separated plain text.
  3. **Verified Architecture Notes (2–3 concise bullets):** Grounded strictly in `profile-facts.md` (e.g., `O(1)` `SpatialGrid`, `15%` fragmentation reduction, `90%+` XGBoost accuracy).
  4. **Instrument Bay (`.demo`):** Explicit top-right label `Interactive Browser Simulation` (replacing ambiguous `Demo`) to clearly separate live UI toys from production benchmarks.

### 4.4 Upgraded Micro-Instruments (Projects 01–06)
1. **01 · ALife Swarm:** 5-step generation progress track (`1..5 -> WAL Batch Commit`) + atomic persistence state badge cycling `IDLE -> checkpoint.tmp -> fsync() -> checkpoint.dat`.
2. **02 · Multilingual Tokenization Optimizer:** Sample selector (`नमस्ते`, `tokenization`, `read_file()`) with side-by-side `Baseline` vs `Optimized` piece counts, `-Δ%` reduction pill, and color-coded token chips (`--text-muted` baseline vs `--accent-chip-fg` optimized).
3. **03 · Smart Android Performance Monitor:** 18-sample vertical bar chart with `35°C / 43°C / 50°C` reference ticks, horizontal dashed threshold line synced to the range slider, and color shift from `--accent` to `--telemetry-crit` above threshold.
4. **04 · Explainable House Rent Prediction Engine:** Bidirectional zero-centered SHAP horizontal bars (`Parking`, `Furnishing`) showing positive (`--telemetry-live`) vs negative (`--telemetry-crit`) contribution from baseline.
5. **05 · First Agent:** Append-only terminal step trace (`Thought -> Action -> Observation`) rendering completed steps as dimmed history and the current step highlighted in `--accent` / `--telemetry-cyan`.
6. **06 · Graph-Based Network Recommender:** Interactive 5-node (`A–E`) SVG topology using [graph-recommender-diagram.svg](../design/assets/graph-recommender-diagram.svg) as the visual blueprint—clicking a node highlights direct 1-hop edges in `--accent` and 2-hop recommendation paths in dashed `--telemetry-cyan`.

### 4.5 About, Leadership & Verified Stack (`#about`)
- **Left Column:** Narrative bio + two structured credential cards:
  - **Education:** Graphic Era Hill University, Bhimtal · B.Tech CSE (`Aug 2023 – Expected 2027`) · `GPA 7.71 / 10.00`.
  - **Leadership:** Project-Based Learning (PBL) Team Lead (`Aug 2023 – Present`) · 4-member student teams across system design, peer code reviews, Git workflows, API integration, and ML deployment.
- **Right Column (Categorized Stack Matrix):** 4 clean groups (`Languages`, `Systems & Backend`, `AI & Data`, `Core CS`) matching `profile-facts.md` verbatim.

### 4.6 Contact Footer & Command Palette
- **Footer (`#contact`):** Display verified GitHub, LinkedIn, and public email (pending confirmation between `pkarnatak002@gmail.com` and `indianotaku002@gmail.com` per `HANDOFF.md`) with dedicated one-click `Copy` buttons and toast confirmation (`#notice`).
- **Command Palette (`<dialog>`):** Group commands under `Navigation`, `Projects (01–06)`, `Simulation`, and `Copy Links`; maintain visible `aria-selected` highlight synchronized with `ArrowUp`/`ArrowDown` navigation.

---

## 5. Interaction, Motion & Accessibility Standards

- **Motion Curves:** `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` (`140ms` button hover, `200ms` inspector panel swap).
- **Reduced Motion (`prefers-reduced-motion: reduce`):**
  - `ALife Swarm` initializes paused on a balanced orbital snapshot (`running = false`); user can still inspect grid density or manually step/feed.
  - Disable all CSS transitions and glowing pulse animations (`#status::before`).
- **Accessibility & Touch:**
  - Keyboard focus ring: `2px solid #FFA376` with `3px` offset (`-3px` inset on `<canvas>`).
  - Minimum touch target `44px × 44px` on mobile controls (`#commands`, `#grid`, `#pause`, `#catalog` tabs).
  - Zero horizontal overflow verified from `375px` to `1440px+`.

---

## 6. Visual Assets Inventory (`design/assets/`)

| Asset | Purpose | Format & Dimensions | Integration Notes |
| :--- | :--- | :--- | :--- |
| [brand-mark.svg](../design/assets/brand-mark.svg) | Primary `pk.` geometric terminal mark + wordmark lockup | SVG (`160×44` viewBox) | Use in sticky navbar and About header |
| [favicon.svg](../design/assets/favicon.svg) | High-contrast browser tab icon | SVG (`32×32` viewBox) | Reference via `<link rel="icon" type="image/svg+xml" href="...">` |
| [telemetry-backdrop.svg](../design/assets/telemetry-backdrop.svg) | Calibration corner ticks & subtle dot-grid overlay | SVG (`800×450` viewBox) | Layer behind/over `#swarm` canvas with `pointer-events: none` |
| [graph-recommender-diagram.svg](../design/assets/graph-recommender-diagram.svg) | Interactive-ready 5-node (`A–E`) GNN link-prediction blueprint | SVG (`420×220` viewBox) | Blueprint for Project 06 interactive graph SVG |
| [og-card.svg](../design/assets/og-card.svg) | Social / Open Graph share preview card | SVG (`1200×630` viewBox) | Export to PNG (`og-card.png`) for `<meta property="og:image">` |
| [design-tokens-board.svg](../design/assets/design-tokens-board.svg) | Visual palette, WCAG contrast, surface tiers & type specimen sheet | SVG (`1200×820` viewBox) | Design review reference for Piyush & Codex |
