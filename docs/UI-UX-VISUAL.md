# UI/UX & Visual Design System (`zera.id`)

Centralized visual, layout, typography, spacing, and interaction specification for `zera.id`. Every new screen or component update must conform to these rules so the entire product stays consistent and theme-ready from a single source.

---

## 1. Core Design Philosophy: Minimalist Luxury

- **Visual Character**: Clean, calm, athletic luxury — high whitespace discipline, crisp numeric legibility, zero clutter, and effortless one-thumb mobile ergonomics.
- **Single-Source Styling**: Define all colors, surface elevations, radii, and theme overrides centrally in `src/app/globals.css` and shared primitives in `src/components/dashboard/tabs/shared.tsx`. Never scatter arbitrary hex codes, custom shadows, or one-off button styles across feature files.
- **Direct Utility**: Every tab opens immediately into actionable content. Never add intermediate splash gates, decorative filler paragraphs, or nested buttons.

---

## 2. Color System, Themeability & Contrast Laws

1. **Centralized CSS Tokens (`src/app/globals.css` — All-Light 60-30-10 Rule)**
   - **60% Dominant Canvas**: Crisp pure white or refined luxury off-white (`--background`, `--surface-60`). Dark themes are not used on the member app.
   - **30% Structural Surfaces**: Soft tinted secondary surfaces (`--surface-30` / `#ececea` mapped via `--lux-card-bg`, `--lux-track-bg`, `--lux-dock-bg`) framing cards, widgets, and list groups.
   - **10% Dual Accent & Ink**: High-contrast ink (`--foreground` / `--lux-text-primary`) and active brand accents (`--lux-accent-solid`, `--lux-accent-gradient`, `--lux-brand-accent`).
   - **Semantic Ratings (`GOOD` / `AVG` / `BAD`)**: Restrained mineral tones (`--semantic-green`, `--semantic-yellow`, `--semantic-red`) — never raw neon RGB.
2. **Easy Theme Switching**
   - Components must rely on semantic classes and CSS variables so changing or locking a theme in `globals.css` / `StylePresetPicker.tsx` updates the entire app, modals, and phone status bar (`<meta name="theme-color">` + `html` background) simultaneously.
3. **Mandatory Contrast Ratios**
   - Primary text & headings on surface: **>= 7:1** target (**>= 4.5:1** strict minimum).
   - Secondary labels, timestamps, and units: **>= 4.5:1** minimum.
   - Text over imagery: Always place a bottom-to-top dark scrim (`bg-gradient-to-t from-black/85 via-black/35 to-black/10`) behind white text. Solid white image badges (`bg-white text-zinc-950`) must preserve dark ink in both light and dark themes.
   - Semantic badges (`GOOD` / `AVG` / `BAD`): Crisp white text on semantic fills (**>= 4.8:1**).

---

## 3. Typography Scale (Font, Weight, Tracking, Line-Height)

- **Font Families**:
  - UI, Headings & Copy: `Urbanist` (`font-geometric` / `--font-geometric`)
  - Numbers, Metrics, Dates, Prices & Badges: `JetBrains Mono` (`font-mono` / `--font-mono` + `tabular-nums`)

| Role | Size Classes | Weight | Letter Spacing | Line Height |
| :--- | :--- | :--- | :--- | :--- |
| **Page Title (`h1`)** | `text-2xl sm:text-3xl` (24–30px) | `font-medium` (500) | `-0.02em` (`tracking-tight`) | `1.15` (`leading-tight`) |
| **Section Title (`h2`)** | `text-xl sm:text-2xl` (20–24px) | `font-medium` (500) | `-0.02em` (`tracking-tight`) | `1.20` (`leading-tight`) |
| **Card / Item Title (`h3`)** | `text-sm sm:text-base` (14–16px) | `font-semibold` (600) | `-0.015em` | `1.35` (`leading-snug`) |
| **Metric Hero Number** | `text-2xl sm:text-3xl` (24–30px) | `font-light` (300) | `-0.02em` + `tabular-nums` | `1.08` (`leading-[1.08]`) |
| **Body / Supporting Copy** | `text-xs sm:text-sm` (12–14px) | `font-normal`–`medium` (400–500) | `0em` | `1.50` (`leading-relaxed`) |
| **Group Eyebrow / Micro Badge** | `text-[10px]`–`text-[11px]` | `font-semibold` (600, `font-mono`) | `0.06em`–`0.14em` (`uppercase`) | `1.25`–`1.40` |

---

## 4. Global Spacing, Layout & Radius Tokens

- **Page Shell Widths**:
  - Main Dashboard / Catalog container: `max-w-5xl mx-auto px-4 sm:px-8`
  - Focused Detail / Settings / Metric Modal container: `max-w-xl mx-auto px-4 sm:px-6`
  - Bottom Navigation inner dock: `max-w-md mx-auto px-4`
- **Fullscreen Safe-Area Bleed (Mobile PWA)**:
  - `viewport-fit=cover` + `apple-mobile-web-app-status-bar-style="black-translucent"`.
  - Fixed backdrop (`AuraBackground`) extends across `-env(safe-area-inset-top)` and `-env(safe-area-inset-bottom)`.
  - `FloatingHeader` stays `bg-transparent` at scroll top (`scrollY <= 10`) so status bar and canvas merge seamlessly, switching to frosted blur only when scrolled.
  - Content safe spacing: `paddingTop: calc(4.5rem + env(safe-area-inset-top))`, `paddingBottom: calc(3.5rem + env(safe-area-inset-bottom))`.
- **Vertical Rhythm**:
  - Between page sections: `gap-6` to `gap-8` (`24px–32px`)
  - Inside a section or modal: `space-y-3` to `space-y-5` (`12px–20px`)
  - Grid gutters: `gap-3 sm:gap-4` (`12px–16px`)
  - Grouped list rows: `px-4 py-3.5` with subtle `divide-y`
- **Border Radius Scale**:
  - Standard Cards, Metric Tiles, Grouped Lists, Program Cards: `rounded-2xl` (`16px`, `--radius-card`)
  - Hero Banners & Dialog Sheets: `rounded-3xl` (`24px`)
  - Inputs, Filter Chips, Nav Active Pill, Action Bars: `rounded-xl` (`12px`, `--radius-control`)
  - Compact Pills, Avatars, Spinner Badges: `rounded-full`

---

## 5. Button System & Touch Ergonomics

1. **Standardized Heights & Variants**:
   - **Primary CTA**: `h-10` to `h-12`, `px-4`–`px-5`, `rounded-xl` or `rounded-full`, `bg-zinc-950 text-white text-xs sm:text-sm font-geometric font-semibold active:scale-[0.98] transition`.
   - **Filter / Category Chip**: `h-10 px-4 rounded-xl bg-white border border-zinc-200/80 text-xs sm:text-sm font-geometric font-semibold active:scale-[0.98] transition`.
   - **Compact Single-Row Action Bar** (e.g., Home `My Program` bar): `w-full h-12 px-4 rounded-2xl bg-[#ececea] flex items-center justify-between`.
   - **Back Button**: Always use shared `<HeaderBackButton />` (borderless `ArrowLeft` + label).
2. **Full-Width Hit Targets**:
   - Section headers with navigation arrows (`Explore All Programs`, `Online Programs`, `Hybrid Programs`, `Hybrid Programs Available In`, `Top Community`, `My Program`) must wrap the **entire row** (`w-full flex items-center justify-between`) inside one `<button>`, never just the trailing icon.
   - Never place a `<button>` inside another `<button>`.
3. **Refresh, Startup Skeleton & Bottom Navigation**:
   - **Single Launch Splash + Instant Skeleton**: Only one unified first-paint splash (`#zera-pwa-splash`) is shown at cold start and dismissed immediately on hydration; SSR data waits render lightweight structural skeletons (`DashboardSkeleton`), never a secondary logo splash.
   - **Bottom Nav (`4 tabs`)**: Active tab shows **Icon + Label** (`flex-[1.6] h-9 rounded-xl`) with a subtle reload icon at index; double-tapping an active index tab turns the tab icon into a spinning loader while refreshing. Pull-to-refresh renders an icon-only circular spinner (`PullToRefreshBanner`).
---

## 6. Image, Card & Media Proportions

- **Program Banner Cards (`Explore` & `My Program`)**:
  - Carousel card: `w-[300px] sm:w-[344px] h-[168px] sm:h-[186px] rounded-2xl overflow-hidden`
  - Grid card (`My Program` / Catalog): `w-full h-[176px] sm:h-[192px] rounded-2xl overflow-hidden`
  - Always `object-cover` with top format/category badges and bottom 2-line max hierarchy (Title + Price or Status/Organization).
- **Curated Bottom Cards (`Explore`)**: 1-column `grid-cols-1 gap-3`, `w-full h-[156px] sm:h-[184px] rounded-2xl`, rendered directly with no section heading.
- **Program Detail Hero**: `w-full min-h-[195px] sm:min-h-[225px] rounded-3xl object-cover`.
- **Top Community Chips**: Maximum **5 items** (`slice(0, 5)`), `h-12 px-3 rounded-xl`, square logo `w-7 h-7 rounded-lg object-cover` + Community Name only.
- **User Avatars**: Strictly `rounded-full object-cover` (`w-8 h-8` top bar, `w-14 h-14 sm:w-16 sm:h-16` Profile card; uploads resized client-side to `384×384` JPEG `0.85`).
- **Buddy Character (`Home`)**: Fixed circular frame `w-[84px] h-[84px] sm:w-[94px] sm:h-[94px]` with static `<circle />` SVG (never morphs shape, no chat bubble) + user's Full Name, Joined Programs count, and Daily Logging Streak (7-day grace period) beside it.

---

## 7. Tab-Specific UX & Motion Guardrails

- **Home**: 5-date centered strip -> Buddy + Profile -> `Tasks | Metrics` subtabs -> simplified check-ins (`Water`: daily total on top + Glass/Bottle + `+` custom vessel; `Steps`: numeric input + `-100`/`+100`) -> every `Metrics` card clickable to its dedicated Calculation & History page -> 1-row `My Program` bar.
- **Profile**: Opens directly to compact identity card + language row + single-line grouped settings + direct `Log Out` button.
- **Admin (`/admin`)**: Enforce desktop viewport guard for dense table, batch, and curriculum management.
- **Battery-Safe Motion**: Animate only `transform` and `opacity`; pause ambient animations automatically via `IntersectionObserver` and `visibilitychange` when off-screen.
