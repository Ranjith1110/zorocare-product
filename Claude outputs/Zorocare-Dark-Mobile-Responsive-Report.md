# ZoroCare: Dark Theme, Mobile/Tablet App Shell and Responsive Refinement Report

- **Scope:** `client/` only.
- **Not touched:** `server/`, the database, API calls and payloads, auth, permissions, route URLs and business logic.
- **Not done:** no commit, no push.
- **Date:** 2026-12-04
- **Baseline:** the state after the previous redesign (second pass), which matched your machine by source hash before this work began.

Verified results are marked **Verified**. Anything not tested is listed in §20.

---

## 1. Previous issues identified
I inspected the code and took fresh screenshots of the previous version before changing anything.

**Dark mode**
1. **Colours were not from the brand.** Primary was `#8050D4`/`#9062DF`, brand text was `#C4A5FF`, and surfaces were blue-grey (`#101114`, `#191b20`) with no brand undertone.
2. **The global palette remap caused real bugs:**
   - 600–900 shades were swapped for light tints. So `bg-purple-600`/`700` buttons and avatars became light lavender with white text, about 2:1 contrast.
   - The always-dark website heroes (`bg-ink`) had their light text (`text-gray-200/300`) turned dark, which made it unreadable.
   - The always-dark "Onboarding Task" card on the Super Admin and Admin dashboards rendered its titles almost invisible (1.16:1).
   - `text-purple-200` on the purple comparison header in Subscription was 1.02:1.

**Mobile and tablet**
1. No app-style navigation. Phones and tablets still used the desktop pattern: a hamburger opening a side drawer.
2. Hub KPI tiles squeezed the icon and text side by side in two narrow columns, so labels such as "vs last month" wrapped onto 3–4 lines.
3. Search, Filter and Export were cramped into one row. The search box was cut down to "Search by nar…".
4. Record cards showed every field as an equal label/value row, so each card was about 300px tall.
5. Tablets (640–1023px) showed horizontally scrolling 850–1000px tables with clipped columns.
6. Insurance and Corporate dashboards showed six full-width KPI cards in one column on phones. The History KPI strip ran off-screen.
7. User History put the long filter sidebar (11 category rows) before the bookings. Booking rows broke IDs mid-word ("ZC-" / "482913").

**Dialogs**
1. All dialogs used the same bottom sheet, including multi-field forms and multi-step flows.
2. A dialog inside a `space-y-*` stack inherited that stack's margin. That shrank the overlay by 28px, so full-height dialogs sat off-screen at the top. This bug already existed and is now fixed for every dialog.

**Light-mode accessibility (shared fix)**
- 690 of 3,542 text elements were below WCAG AA at 390px. Mostly `#9ca3af` helper text (2.6:1) and small emerald trend text (2.4–3.6:1).

## 2. Final dark mode palette
| Token | Value | Purpose |
|---|---|---|
| `--zc-bg` | `#100C16` | App background (#16002C undertone) |
| `--zc-surface` | `#191320` | Cards, sheets, bottom nav |
| `--zc-surface-2` | `#22192C` | Inputs, secondary panels |
| `--zc-elevated` | `#2B2037` | Elevated layers |
| `--zc-border` / `-strong` | `#392B47` / `#4D3B5D` | Hairlines / stronger dividers |
| `--zc-text` | `#F5F1FA` | Primary text (16.3:1 on surface) |
| `--zc-text-muted` | `#D1C7DC` | Secondary text (11.2:1) |
| `--zc-text-subtle` | `#A99BB8` | Muted text (7.0:1) |
| `--zc-primary` / `-hover` | **`#5301AB` / `#43008A`** | Filled buttons, active pills (white text 10.7:1 / 13.1:1) |
| `--zc-brand-text` | `#B28DD9` | Brand-coloured text, icons, focus ring, active indicators (6.7:1 on surface) |
| `--zc-brand-soft` | `#2A1048` | Selected and active tints |
| `--zc-accent` | **`#FD5800`** | Secondary accent (5.7:1 as text on surface) |
| `--zc-ink` | **`#16002C`** | Deep brand sections |
| Neutral scale (gray/slate/zinc/neutral/stone) | `#1D1626 … #FAF7FD` | Brand-tinted instead of blue-grey |

- **Brand text tint:** `#B28DD9` is `#5301AB` mixed 55% toward white, so it keeps the same hue. It is used only where `#5301AB` itself is too dark to read on dark surfaces (1.7:1).
- **Kept unchanged:** the four official colours.
- **Overlay:** `rgb(8 4 14 / .72)`.
- **Scrollbars:** `#4D3B5D`.
- **Light mode:** unchanged except the accessibility adjustments in §18. Light `--zc-text-subtle` moved from `#64748B` to `#586477`.

## 3. Brand colour consistency
- **Filled controls in dark mode now use the real brand colours:** primary buttons, the desktop navbar's active pill and avatars use `#5301AB`, with hover `#43008A`.
  - Product purple fills (`bg-purple-600/700`, `bg-violet-600/700`) in dark mode map to `#5301AB` / `#43008A` instead of Tailwind's `#9333EA`.
  - A 1px white hairline at 8% opacity keeps filled brand buttons separate from the dark surfaces, with no glow.
- **No gradients, neon or glows were added.** Shadows in dark mode are limited to the bottom nav and sheet edges.
- **Pastel chips and icon tiles (50–300 shades):** these are soft washes over `#191320`, so they pick up the plum undertone instead of grey.

## 4. Dark mode component fixes
- **Global remap replaced with purpose-specific rules.**
  - 600–900 Tailwind shades are no longer remapped globally, so filled buttons and badges keep white-text contrast.
  - Coloured *text* and *borders* in those shades get readable tints through 47 explicit rules, generated only for classes the code actually uses.
- **Always-dark sections keep their original neutral scale.** This covers `bg-ink` heroes, `bg-[#0f001f]`-style sections and image scrims. The website heroes read correctly again.
- **Onboarding Task card** on the Super Admin and Admin dashboards: uses fixed white-alpha text, so it reads in both themes.
- **Light tints used as text on coloured headers** (`text-purple-100/200`, `text-emerald-300`) keep their light values in dark mode.
- **Subscription comparison:** "not included" dashes use `text-fg-subtle` and have `aria-label="Not included"`.
- **Carried over and re-verified:** autofill colours, scrollbars, `<option>` backgrounds, focus ring (`#B28DD9`) and placeholders.

## 5. Mobile app layout (below 1024px)
- **App bar:** 56px plus the top safe area. It holds:
  - the logo, plus the existing co-brand logo for Insurance and Corporate
  - notifications
  - a profile avatar that opens the More sheet
  - The desktop link row stays hidden below 1024px, as before.
- **Bottom navigation:** four destinations plus **More** (§7).
- **Content spacing:** content clears the bar plus the home indicator. **Verified:** the last content ends at y=756 and the bar starts at y=787 on a 390×844 screen, in all five portals.
- **Safe areas:** left/right/top/bottom insets are applied to the app bar, content, bottom nav and sheets.
- **Screen by screen:** see §9. The layouts were edited per component, not by a global codemod.

## 6. Tablet layout (640–1023px)
- **Navigation:** the same app bar and bottom nav. Items show the icon and label side by side, centred in a maximum 672px bar. The More sheet is anchored to the bottom with a maximum width of 512px.
- **KPI grids:** 4 across for the hubs, 5 across for Medical Centers and Service Hub, 3 across for the Insurance and Corporate dashboards and History.
- **Record lists:** cards with a four-column detail grid instead of 850–1000px tables that needed horizontal scrolling (§11).
- **User portal:** Book-a-Service, benefits and discount grids are 3 across; Smart Ring "How it helps" is 4 across.
- **1024px and up:** the desktop navbar and desktop layouts return unchanged. **Verified:** at 1024 and 1280px the bottom nav is hidden, the navbar links are visible, and the header height is 74px, the same as before.

## 7. Bottom navigation
**Placement:** the new `components/common/MobileAppNav.tsx` is rendered by each existing navbar, so there is no second route or permission list.
- Each navbar passes in the same permission-filtered `visibleLinks` / `navLinks` that its desktop links use.
- It also passes its existing `handleLogout`, account name/detail, and (for the four admin-type portals) the existing Subscriptions button.

**Destinations (Verified by automation, all permissions granted):**
| Portal | Bottom bar | More sheet |
|---|---|---|
| Super Admin | Home, Users, Corporate, Services, More | Administration, Insurance Hub, Medical Centers |
| Admin | Home, Users, Insurance, Services, More | Corporate Hub, Medical Centers |
| Insurance | Home, Corporates, Users, Services (Sponsored), More | Healthcheckups, Other Services, History |
| Corporate | Home, Users, Services (Sponsored), History, More | Healthcheckups, Wellness Services, Care Programs, Dental |
| User | Home, Benefits, Family (Dependents), History, More | Smart Ring, Subscription |

**How it behaves:**
- **Permissions:** if a preferred destination isn't permitted, the next permitted link fills its slot. Nothing unauthorised is ever shown.
- **Links:** every existing destination is reachable. Each link keeps its full name as its accessible name.
- **More sheet:** holds the remaining destinations as tiles, the account card, the existing Subscriptions action, Appearance (Light/Dark/System) and Sign out.
- **Active state:** a pill behind the icon, brand-tinted text and `aria-current="page"`. More highlights when the current page lives inside it.
- **Touch and feedback:** targets are at least 56px tall, with press feedback (`scale(.96)`). Reduced motion is respected.

**Corporate links:** the existing Corporate links to `/corporate/wellness-services`, `/corporate/care-programs` and `/corporate/dental` still have no routes. They are shown exactly as the desktop navbar shows them and remain documented, not fixed.

## 8. Desktop navbar preservation
At 1024px and up, all five navbars render the same markup as before: logo, link order, labels, active pill, profile dropdown with Appearance, Subscriptions and logout. **Verified** at 1024, 1280, 1440, 1536, 1920 and 2560px.

What changed below 1024px only:
- the hamburger and drawer are replaced by the avatar, bottom nav and More sheet
- the header gets the `zc-appbar` sizing hook

The website's marketing navbar is untouched and gets no bottom nav. Login pages are unchanged.

## 9. Screen-by-screen responsive fixes
| Screen(s) | Change |
|---|---|
| Super Admin and Admin: Dashboard, Administration, Insurance/Corporate/User Hub, Medical Centers | KPI tiles: icon above text below 1024px (row layout kept on desktop); 2-up on phones, 4/5-up on tablets |
| Same hubs (7 toolbars) | Search fills the row; Filter becomes an icon button (`aria-label="Filter"`) next to Export on phones; Export gets `aria-label="Export"` |
| Super Admin and Admin: Service Hub | KPIs as above; status and sort selects side by side; service cards compact on phones (smaller icon, 2-line description), 2-up from 480px |
| Insurance and Corporate: Dashboard | Six KPI cards: 2-up on phones, 3-up on tablets; label under the icon (right-aligned label kept on desktop); trend text wraps |
| Insurance and Corporate: History | KPI strip becomes a grid below 1024px (scrolling strip kept on desktop); filters as a 2-column grid (date and Filters full-width); panel padding 16px on phones |
| User: History | Category list becomes a swipeable chip row below 1280px; booking titles up to 2 lines; IDs don't break; status stacks above the chevron on phones |
| User: Dashboard, Benefits, Smart Ring | Tablet grids 3/4-up (§6) |
| User: Subscription | The comparison table keeps intentional horizontal scrolling with the sticky Benefits column (comparison tables are exempt by spec); "—" now readable |
| All record tables (16) | §11 |
| All dialogs | §12 |

## 10. Portal coverage
Every route in all five portals, plus all 10 website and login routes, was screenshotted at 21 widths in light and dark (§16).

**Reviewed visually:**
- every portal route at 390px and 820px, light and dark
- the matrix spot checks at 320, 480, 640, 768, 1024 and 1180px
- the website and login pages at 390px and 1440px in dark mode

**Not reviewed one by one:** the nested detailed-service screens (Service Hub → Manage Service) and the Insurance/Corporate other-services sub-views. They share the page's tokens and dialogs but weren't opened individually in this pass (§20).

## 11. Responsive tables
`ResponsiveTables.tsx` now also tags each cell's role (`status` or `actions`) from its column heading. The CSS lays each row out as a card:
- **Identity first:** the first column spans the card, with no label.
- **Status top-right:** shown as the existing badge, next to the identity.
- **Other fields:** a compact two-column grid (four columns on tablets), with a small uppercase label above each value.
- **Actions:** the existing buttons sit along the bottom, right-aligned, with 40px minimum targets.

The same data and columns now take about half the height of the previous version. All cells, columns, handlers and empty/loading rows (colspan) are preserved. Applies below 1024px; 1024px and up shows the normal table.

## 12. Forms, dialogs and charts
- **Full-screen on phones** (`zc-modal-full`):
  - Add/Edit Dependent
  - Crop Profile Photo
  - TeleConsultation booking flow
  - Paid/Discounted booking flow
  - Link Health Insurance
  - Top safe-area padding; dialog content scrolls inside.
- **Bottom sheets:** confirmations and short views (plan switch, unpaid confirmation, insurance details, report preview, ring setup and sizing, the six "Login Credentials" share dialogs).
- **Tablet and desktop:** centred dialogs as before.
- **Margin fix:** dialogs no longer inherit sibling margins. **Verified:** the Add Dependent dialog now sits at y=0 with height 844 on a 390×844 screen (it was y=-28 before).
- **Form behaviour on phones:**
  - 16px input text on phones (prevents iOS zoom on focus)
  - 44px close buttons
  - `scroll-margin` so focused fields scroll clear of the keyboard
  - Escape and focus trapping as before
- **Charts:**
  - colours come from the theme tokens (previous pass)
  - containers are fluid
  - legends wrap
  - no chart data or calculation was changed

## 13. Modified files (36 modified, 1 new)
- **Shared and core:**
  - `index.css`
  - `components/common/ResponsiveTables.tsx`
  - 5 layouts (one class: `zc-main`)
- **Navbars (5):** Admin, Corporate, Insurance, SuperAdmin, User.
- **Super Admin (7):** Administration, CorporateHub, Dashboard, InsuranceHub, MedicalCenters, ServiceHub, UserHub.
- **Admin (6):** CorporateHub, Dashboard, InsuranceHub, MedicalCenters, ServiceHub, UserHub.
- **Insurance (2):** Dashboard, History.
- **Corporate (2):** Dashboard, History.
- **User (7):** Dashboard, Dependents, History, Services, SmartRing, Subscription, TeleConsultationFlowModal.

## 14. New presentation file
`components/common/MobileAppNav.tsx` (261 lines) contains the bottom navigation and the More sheet.
- **Why it's needed:** the same presentation is shared by five navbars. A copy in each would mean five copies of the same markup.
- **What it holds:** presentation only. It takes the navbars' existing permission-filtered links and handlers, and holds no routes or permissions of its own.
- **No new dependencies:** icons come from `react-icons`, which is already installed.

## 15. Screenshots (sent with this report)
- `P3-Mobile-Shell-Before-After.png`: User dashboard on a phone, previous version vs now (light and dark).
- `P3-Record-Cards-Before-After.png`: Super Admin User Hub at 390px and 820px, before vs after.
- `P3-More-Sheet-and-Fullscreen-Dialog.png`: More sheet (light and dark), full-screen Add Dependent, and the tablet sheet.
- `P3-Dark-Palette.png`: dark-mode screens across the portals.
- `P3-Website-Dark-Fix.png`: website heroes, before vs after the dark-section fix.

## 16. Responsive testing matrix (Chromium, Playwright)
| Run | Widths | Pages | Result |
|---|---|---|---|
| Portals, light | 320, 360, 375, 390, 412, 430, 480, 540, 600, 640, 768, 820, 834, 1024, 1180, 1280, 1366, 1440, 1536, 1920, 2560 | 32 routes × 21 = 672 | **0 horizontal overflow, 0 page errors** |
| Portals, dark | same 21 widths | 672 | **0 horizontal overflow, 0 page errors** |
| Website and login, light and dark | same 21 widths | 10 routes × 21 × 2 = 420 | **0 horizontal overflow, 0 page errors** |
| Landscape phone 844×390 (dark) | User dashboard and More sheet | – | No overflow; sheet fits (y=47, h=343) |
| Tablet portrait 820×1180 (dark) | Super Admin User Hub and More sheet | – | Visually checked |

Screens were also checked visually, not just for overflow (§10).

## 17. Theme testing (Verified by automation)
- Switching to Dark from the More sheet applies immediately, without a reload.
- The preference survives a reload.
- It survives login and logout (the earlier `clearLocalStoragePreservingTheme` and logout tests passed again).
- System mode follows the OS setting (re-run in the previous pass and unchanged).
- The theme is applied before first paint by the existing inline script, so there's no flash.
- The theme works the same in all five portals, on the login pages and on the website.
- More sheet in every portal: it opens, focus moves inside, Escape closes it, and page scrolling is restored afterwards.
- The profile avatar also opens the sheet.
- Picking a destination in the sheet navigates there and closes the sheet.

## 18. Contrast verification
I measured every visible text element. Each text colour was composited over its real background stack, with opacity, and compared against AA: 4.5:1, or 3:1 for large text. That covers 3,542 text elements across 29 portal routes per run.

| Theme / width | Below AA, before this pass | Below AA, now |
|---|---|---|
| Dark, 390px | 87 | **49** |
| Dark, 1440px | n/a | **51** |
| Light, 390px | 690 | **129** |
| Light, 1440px | n/a | **137** |

**What remains, mostly:**
- White on the brand orange `#FD5800` is 3.2:1 in both themes. It's a brand-level decision, so I left it (§20).
- White on small coloured badges over images and on avatar circles (2.4–3.8:1).
- A few `gray-500` captions at 4.4:1 on grey panels.

**Light-mode changes (shared accessibility fixes, colour only):**
- `text-gray-400` (`#9CA3AF`) now renders as `#6B7280` (4.8:1).
- Small emerald trend and status text now uses `#047857` (5.2–5.5:1).
- `--zc-text-subtle` is now `#586477`.

## 19. Build, TypeScript and lint
- `tsc -b`: **passes**.
- `vite build`: **succeeds**. The existing chunk-size warning is unchanged.
- ESLint: **175 errors and 3 warnings, identical per file and per rule to the baseline.** No new findings, and none removed by unrelated refactoring.
- `git diff -- server`: **empty**, checked on your machine after write-back (§21).

## 20. Limitations and untested scenarios
- **Browsers and devices:**
  - Only Chromium was tested. WebKit and Firefox were not available in this environment.
  - No real iOS or Android devices were used. Safe-area insets, the on-screen keyboard and `dvh` behaviour were verified only as CSS, not on hardware.
- **Not tested one by one:**
  - the nested detailed-service screens (10 per admin portal)
  - Insurance and Corporate other-services sub-views
  - image cropping on a real photo
  - the full TeleConsultation and payment steps against a real backend
  - (The dialogs themselves were classified and opened; the Add Dependent and More sheets were measured.)
- **Images:** test runs blocked external images, so service cards show alt text in screenshots. Real images will fill those areas.
- **Contrast you may want to decide on:** white on `#FD5800` is 3.2:1. Raising it to AA would need either dark text (`#16002C` on orange is 6.1:1) or a darker orange for filled buttons. I left the brand colour as it is.
- **Not changed:**
  - The Corporate links with no routes (§7).
  - Static template content on the dashboards ("Welcome in, Nixtio", Alex Chen, calendar).
  - Sample-data labels: kept.
- **Readiness:** this is frontend presentation work only. The backend and security issues from the audit are still open. Do not treat the app as production-ready on the strength of these changes.

## 21. Unchanged backend, API, auth and business logic
- **Diff review:** the full diff against the previous state has no changes to `fetch`/axios calls, API URLs, payloads, `localStorage` auth keys, permission filters, route definitions or `navigate()` targets. Navbar changes only remove the drawer markup and add `<MobileAppNav … />`, fed by the existing link arrays and handlers.
- **Untouched areas:** `server/` and the database.
- **Write-back integrity:**
  - Before writing, the client source hash on your machine matched the previous write-back (`49ff1b2a…`).
  - After writing, it matched the tested build (`9a788961…`). `git status --porcelain server` on your machine is empty.
