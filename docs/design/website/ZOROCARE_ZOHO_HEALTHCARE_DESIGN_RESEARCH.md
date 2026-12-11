# ZoroCare — Zoho Healthcare Design Research

Reference: https://www.zoho.com/healthcare/ — inspected 2026-12-11 in Chrome (Claude in Chrome side panel).
Scope: research only. No ZoroCare source code, database, backend or authentication was changed. No Zoho assets were downloaded.

**Evidence tags used throughout**

| Tag | Meaning |
|---|---|
| **[M]** | Measured in the browser: computed CSS, DOM geometry, or script output |
| **[O]** | Directly observed on screen (screenshot or interaction), no number measured |
| **[E]** | Visual estimate from a screenshot |
| **[Z]** | Existing ZoroCare project value, read from the repository (read-only) |
| **[R]** | Recommended value for the future ZoroCare implementation |

---

## 1. Research methodology

1. Opened the reference page in the user's Chrome tab and scrolled it top to bottom, taking screenshots at every section (header, hero, six content sections, form band, footer).
2. Ran scripts in the page to read computed styles (font, size, line-height, letter-spacing, colour, padding, radius, shadow, transition), bounding boxes and image natural/rendered sizes for every section.
3. Interacted with the header menus (Products and Solutions dropdowns), the Solutions tab control, and the mobile menu; scrolled to observe the sticky header and the scroll-revealed content.
4. Responsive: the browser window could not be sized to arbitrary widths (the side panel takes ~386 px and the minimum window gave a ~406 px viewport). To still get real layout values, I loaded the same-origin page into hidden iframes at **1920, 1440, 1280, 1024, 768, 430, 390, 375 and 320 px** and read geometry and computed styles in each. Real window screenshots exist only at ~406 px (mobile) and ~1406 px (desktop). **No screenshots were taken at the other widths.**
5. Read the ZoroCare public website source in the repository (read-only) to ground the adaptation.

### Limitations that apply to every section

* Desktop values were read at a 1406 px-wide viewport (device pixel ratio 2). Sizes that are fluid (clamped) are reported at the other widths in §15.
* Heading colour reads as `rgb(0,0,0)` or `transparent` on gradient headings, because they use background-clip text. **Gradient stops were not measured**; only the look was observed.
* Card padding and radius for the Outcomes and Developer cards could not be read (class names did not match my selectors), so those are **[E]**.
* Hover and focus states were barely tested (§14, §17).
* Animation durations of the scroll reveal could not be read (they had completed when measured).
* Screenshots were reviewed during the session but are not embedded in this document.
* Page-load timing, Lighthouse and Core Web Vitals were not measured.

---

## 2. Reference website information

| Item | Value |
|---|---|
| Page | "Zoho for Healthcare — Healthcare, Connected. Care, More Human." |
| Document height | 8 755 px at a 1406 px viewport [M] |
| Structure | 1 `header`, 1 `main` with 7 `section`s, 1 `footer`. No `<nav>` element (menus use `div.menu.nav`) [M] |
| Font | Zoho Puvi (proprietary), five weights as separate families: Regular, Medium, SemiBold, Bold, ExtraBold. Every weight is set through the family name; `font-weight` is 400 everywhere. `font-display: swap` [M] |
| Libraries | jQuery is present. GSAP, Lenis, AOS and Framer were **not found as globals**. That is not proof they are absent [M] |
| Scroll-reveal | Content wrappers carry classes `bottom-animated middle-animated animated top-animated` [M] |

---

## 3. Section inventory (actual order)

| # | Section (CSS class) | Top, height at 1406 px | Background | Vertical padding (top / bottom) | Purpose |
|---|---|---|---|---|---|
| 0 | Header: promo bar, global header, product header | 0, 199 | promo: blue-to-violet gradient [O]; global: white; product: `#F5F8FF` | n/a | Brand and product navigation |
| 1 | Hero (`zwc-hero-section`) | 199, 974 | `#F5F8FF` (rgb 245,248,255) | 71.3 / 63 | Positioning, CTAs, ecosystem diagram, three value props |
| 2 | Outcomes (`zwc-better-care`) | 1172, 1200 | navy `#0C1840` (rgb 12,24,64) | 178.5 / 130.8 | Four benefit cards |
| 3 | Solutions (`zwc-solutions`) | 2373, 1727 | `#F5F8FF` | 137.2 / 163.5 | Tabbed product stories by customer type |
| 4 | ABDM compliance (`zwc-abdm`) | 4100, 1586 | navy | 123.2 / 141 | Two large panels (clinics, hospitals) |
| 5 | Developers (`zwc-dev`) | 5686, 1142 | `#F5F8FF` | 131.6 / 151.3 | Three illustrated cards |
| 6 | How it connects (`zwc-how-it-connects`) | 6828, 799 | navy | 122.2 / 156.1 | Four-step diagram |
| 7 | Early access (`zwc-innersec`) | 7627, 825 | white | 131.6 / 131.6 | Headline plus form card |
| 8 | Footer | 8452, 304 | `#262626` (rgb 38,38,38) | n/a | Contact, social, search, legal |

The page alternates **light, dark, light, dark, light, dark, white, dark footer**. This alternation is the main device that separates topics [O].

### Per-section detail

#### Section 1 — Hero
* Layout: centred single column inside a 1280 px wrapper [M]. Eyebrow-free.
* H1 "Healthcare, connected. / Care, more human.": 42 px / 50.4 px, Puvi Bold, letter-spacing −2.82 px (−0.067 em), box 835 px wide [M]. Line 1 is a blue gradient, line 2 is dark slate [O].
* Lead paragraph: 20 px / 30 px Regular, colour `#1B1D21`, 887 px wide, 20 px above [M].
* Buttons: two, 57 px high, radius 10 px, 16 px SemiBold uppercase-looking label, letter-spacing −0.8 px. Primary `#E42527` (191 px wide, "GET IN TOUCH"); secondary `#3B4E83` (303 px wide). Each has a circled-arrow icon at left [M][O].
* Visual below the buttons: a half-circle "ecosystem" built from dashed SVG arcs (`zwc-hero-arc-outer.svg` 820×458, `arc-mid` 690×393, a 2×233 vertical dashed divider), labelled "CLINICAL CARE" and "NON-CLINICAL", with four pill chips (Doctors' notes, Reminders, Clinical devices, Appointments) positioned around it [M][O]. Chips are white, pill-shaped with a gradient icon tile, 1 px light border [O].
* A blue-to-indigo rounded strip with three icon + text items overlaps the hero and the next dark section: about 1026 px wide, about 115 px high, radius about 20 px [E].
* Hero art is SVG, not raster.

#### Section 2 — Outcomes
* Left column (about 400 px): pill eyebrow "Outcomes" (34 px high, 1 px border `#3B72D0`, background rgba(12,33,68,.3), radius 7 px, 10 px ring icon) [M]; H2 32 px / 40 px ExtraBold with a teal-to-yellow gradient on the first line and white on the rest [M][O]; lead 18 px / 28 px white; two legend items with coloured squares [O].
* Right: a 2×2 grid of cards, each about 326×253 px at the 1349 px screenshot frame, radius about 24 px, translucent navy fill, 1 px light border [E]. Each card: 44×44 gradient icon tile (SVG), H3 20 px / 24 px SemiBold, letter-spacing −0.4 px, body 16 px / 22 px [M].
* **Observation:** the cards use a translucent, blurred look. ZoroCare's brief excludes glassmorphism, so this treatment is **not** carried over (§18).

#### Section 3 — Solutions (tabbed)
* Header row: pill eyebrow "Solutions"; H2 45 px / 56.25 px ExtraBold, letter-spacing −0.936 px (−0.021 em), first line blue gradient and second slate; short paragraph on the right, 18 px [M][O].
* Tab control: 712 × 60 px, white, 1 px border `#BECAE7`, radius 12 px, padding 4 px. Tabs are 50 px high, radius 9 px, padding 0 30 px, 16 px Medium. Active tab fills solid blue with white text. Transition: background-color and color, 0.25 s ease [M].
* Three tabs: "For clinics", "For multi-specialty clinics", "For hospitals and hospital groups". The tab buttons have **no `role="tab"` / `aria-selected`** [M].
* Panel (2 columns, text left, visual right): H3 37.6 px / 43.2 px Bold `#282D3F`, letter-spacing −0.94 px; body 18 px / 28 px `#3D4350`; text link with arrow ("Explore solutions for clinics →"); on the other tabs a two-row link list (product name plus short descriptor and arrow) [M][O].
* Visual: a dark gradient "stage", radius 32 px, shadow `rgba(123,144,221,.15) 0 24px 50px`, containing an SVG product screen (646×438 natural, displayed 663×450) [M]. When I switched to tab 2 the stage was a plain gradient with no screen visible at capture time; the content may load with delay [O].

#### Section 4 — ABDM compliance
* Header like Section 2 (eyebrow, 32 px H2 with gradient first line, right-hand paragraph).
* Two full-width panels (1263 px), radius 32 px, `backdrop-filter: blur(30px)`, inset glow `rgba(160,190,255,.06) 0 0 24px`, padding about 68–77 px top, 80–94 px sides [M]. Heights 430 and 565 px.
* Panel anatomy: small coloured label ("For clinics" teal, "For hospitals…" yellow), H3 30.1 px / 35.7 px SemiBold, paragraph 16 px / 26 px, a callout with a 3 px accent left border, and an illustrated mini-UI (a consultation card → AI node → clinical note card; a four-step stepper on a pale card with a "Connecting" badge) [M][O].
* Two buttons exist in the DOM (`#2755DC`, radius 9 px, 17 px Medium) but had zero size at capture, so their visible state was **not verified**.

#### Section 5 — Developers
* H2 45 px / 56.25 px (same style as Section 3), lead 18 px / 28 px `#15171E`, 804 px wide [M].
* Three equal white cards, about 378 px wide, thin border, radius about 14 px [E]; each has an illustration panel on top (about 378×180 px, a blue gradient with a node diagram) [E], then H3 22.5 px / 26.25 px Bold `#2D3245`, body 16 px / 24 px, and for the third card a text link. The third card is visibly dimmed [O].
* Decorative SVGs: card glow 388×557, "shine" 1231×950, dashed connector lines 399×142, 30 px glyph icons [M].

#### Section 6 — How it connects
* Centred pill eyebrow and H2 49 px / 58.8 px ExtraBold, letter-spacing −0.94 px, gradient text (colour computes to transparent) [M].
* Four steps in a row, each 292 × 357 px [M]. Each: a ~90 px circular gradient icon (orange, violet, blue, green) with a partial orbit arc, a coloured "STEP 0N" label (uppercase, wide tracking), H3 20 px / 22 px SemiBold, body 16 px / 24 px, text ~230 px wide, centred [M][O].
* Curved connector SVGs between steps (291×76, 291×76, 251×46) and a glowing "spark" that travels along them: CSS animations `zwc-hic-spark-intro` (4 s) and `zwc-hic-spark-run` (5.2 s) [M].
* Content is **hidden until scrolled into view** (blank on first arrival, visible after a short wait) [O].

#### Section 7 — Early access
* Outer card: background `#F5F8FF`, 1 px border `#D3D3F9`, radius 28 px, padding 49 / 74 px, two columns [M].
* Left: H2 37.7 px / 39.6 px ExtraBold, gradient first line, slate second line; paragraph 18 px / 28 px. Right: a white form card (532 px wide, radius 20 px, padding 40 px) with an email field, a location note, a captcha, a consent line, and a button "REQUEST EARLY ACCESS" (`#E42527`, radius 5 px, 15 px SemiBold, 45 px high, padding 10 / 30) [M].

#### Footer
* Background `#262626`, 304 px high at desktop [M].
* Row 1: mail icon + address left, five social icons right (LinkedIn, Instagram, Facebook, X, YouTube; each a 28–39 px target). Divider. Row 2: a centred site search field (max 650 px). Row 3: legal links at 11 px, separated by thin vertical rules, then a centred 11 px copyright [M][O]. Legal links grid is two 605 px columns with a 30 px gap [M].
* Mobile footer height 436–456 px; at 768 px it is 330 px [M].

---

## 4. Overall design philosophy (why it reads as professional)

Each point is something I measured or saw; none comes from general design advice.

1. **One strong rhythm of alternating backgrounds.** Light `#F5F8FF`, navy `#0C1840`, white, charcoal footer. Topic changes are signalled by background, not by dividers or decorative shapes [O].
2. **A very small, repeated vocabulary.** Eyebrow pill → H2 → lead paragraph → content. The pill is identical in sections 2, 3, 4, 6 (and the tab control reuses the same border-and-radius language) [M].
3. **Headline treatment as the main brand moment.** Two-tone headlines: the first phrase is a gradient, the rest is neutral. The same device appears in the hero, Outcomes, Solutions, ABDM, How it connects, and the form band [O].
4. **Restrained colour.** A single warm red (`#E42527`) is used only for primary action buttons; blue appears only in gradients and tab/active states; navy is a background, not an accent [M].
5. **Illustration, not photography.** The page has no people photographs. Visuals are original SVG diagrams and UI mock-ups, so the page looks consistent and loads light [O].
6. **A consistent 1280 px content wrapper** with large vertical padding on every section (120–180 px) [M].
7. **Calls to action are sparse.** Hero (two buttons), the sticky header button, section-4 buttons, and the final form. There are no mid-page "banner" CTAs [O].
8. **Density is controlled by copy length.** Card bodies are 1–3 short sentences [O].

What it avoids: stock photos, testimonials, logo walls, pricing tables, statistics, badges.
What it does that ZoroCare should treat with care: translucent blurred cards, gradient headline text everywhere, floating glow effects (see §18).

---

## 5. Header and navigation

| Property | Value |
|---|---|
| Structure | Three tiers inside `header` (198.6 px total at ≥1024 px): promo bar 56 px, global Zoho header 75 px, product header 68 px [M] |
| Promo bar | Blue-to-violet gradient, centred message with a yellow link (`#FFEC16`, 16 px Medium) and waveform glyphs on both sides (not checked for motion) [M][O] |
| Global header | White, 75 px, Zoho logo left, five menus, search icon right (not ZoroCare-relevant) |
| Product header | 68 px, background `#F5F8FF`; logo left (about 70–248 px), nav right: Products, Solutions, Resources (15 px Regular, padding 21 / 24 / 21 / 0), then "Get in Touch" (`#E42527`, radius 10 px, 15 px Medium, padding 6 / 18, 35 px high) [M] |
| Dropdowns | Click opens a small white card with rounded corners and soft shadow. Products lists four items, each a bold name over a small grey descriptor; Solutions lists one item. The open item gets a blue underline and a rotated chevron [O]; Escape was pressed afterwards but I did not verify that it closed the menu. Link transitions: all, 0.4 s ease-in-out [M] |
| Sticky behaviour | After scrolling, the promo bar and global header scroll away; the product header becomes `position: fixed`, top 0, white, 68 px, class `is-sticky`, with a 1 px bottom hairline shadow (`rgba(27,31,35,.04) 0 1px 0` plus a soft second layer), z-index 100 [M] |
| Mobile (≤430 px) | The product header drops to 56 px, the logo is centred, total header 119 px. The hamburger is **a fixed square in the bottom-left of the screen**; it opens an upward popover with a search field, accordion rows (Products, Solutions, Resources), "Get in Touch" and "All Zoho Products", and the icon turns into an X [O][M] |
| Breakpoint | Hamburger present at 320–430 px; absent at 768 px and above [M] |

### ZoroCare adaptation [R]
* Keep ZoroCare's existing **single** navbar, logo and links [Z]: Home, About Us, Services, Family Care, Smart Ring, Packages, Contact Us, plus the Login button (`/login`). Do not rename them or add Zoho-style Products/Solutions/Resources menus.
* Reproduce the Zoho **behaviour**, not the three tiers: transparent-to-solid bar, 68 px tall on desktop and 56 px on mobile, a hairline shadow when scrolled, z-index 100.
* The optional promo strip is only added if ZoroCare supplies approved announcement copy. Otherwise omit it.
* Mobile: keep ZoroCare's existing top-right hamburger [Z]. Zoho's floating bottom-left hamburger is unusual and conflicts with ZoroCare's mobile conventions; adopting it is a product decision, not a necessity.
* The Login button takes the position and style of Zoho's "Get in Touch" (right-aligned, 35 px high, radius 10 px).

---

## 6. Hero deep analysis

| Item | Measured |
|---|---|
| Height | 974 px at 1406 px viewport; 906 at 1280; 987 at 1440; 998 at 1920; 767 at 1024; 639 at 768; ~690–720 at ≤430 [M] |
| Vertical padding | Top 28 px (mobile) → 38.9 (768) → 51.9 (1024) → 64.9 (1280) → 73 (1440) → 76 (1920); bottom 63 px (≥768) and 112 px (mobile) [M] |
| Container | 1280 px wrapper, gutter 63–64 px ≥1024 px and 18 px below that [M] |
| Alignment | Everything centred; no side image |
| H1 | Puvi Bold 42 / 50.4 px, ls −2.82 px at ≥1280 px. Fluid: 27 / 32.4 px at ≤430, 30 / 39 at 768, 34 / 40.8 at 1024, 42 / 50.4 at ≥1280 [M] |
| H1 line breaks | A forced break after "connected." gives two lines; the box is 835 px wide at 1406 [M] |
| Lead | 20 px / 30 px, 887 px wide, three lines [M] |
| CTA buttons | 57 px tall ≥768; 52 px at ≤430. Primary 191 px, secondary 303 px; 185 and 298 px wide at 390 [M] |
| Visual | The arc diagram (§3) sits below the buttons and is cut off by the next section; at ~406 px the chips are reduced to small items under the buttons [O] |
| Header relation | The hero starts directly under the 68 px product header on the same `#F5F8FF` colour so the header and hero read as one surface [O] |

### ZoroCare hero blueprint [R]
* **Structure:** same centred stack: gradient first line, neutral second line, lead, two buttons, then an "ecosystem" diagram below.
* **Headline width:** `max-w-[835px]`, lead `max-w-[890px]`, both centred.
* **Typography:** DM Sans (existing). H1 `text-[27px] sm:text-[30px] lg:text-[34px] xl:text-[42px]`, ExtraBold/Bold, line-height 1.2, letter-spacing −0.02 em. (Zoho's −0.067 em is too tight for DM Sans and was measured, not endorsed.)
* **Buttons:** primary = ZoroCare primary `#5301AB`; secondary = outline in ZoroCare primary or `ink #16002C`. Height 52 px mobile, 56 px ≥768, radius 10 px, 16 px SemiBold. Zoho's red `#E42527` is not copied.
* **Section height:** content-driven, about 640–1000 px; no `min-h-screen`.
* **Diagram:** a half-circle with dashed arcs and four to six chips naming ZoroCare services (§ Blueprint). Display 810 × 452 px at ≥1280; scales to 100 % width below.
* **Mobile:** chips collapse to a single row of small pills under the buttons; arcs are hidden.
* **Whitespace:** top 64–76 px, bottom 63 px at desktop. The Zoho values are accepted here because they are modest.

---

## 7. Layout and grid system

| Question | Finding |
|---|---|
| Max content width | **1280 px** on every section (`.content-wrap`) [M] |
| Gutter | 18 px (≤768) and 63–64 px (≥1024), then capped by the 1280 wrapper: at 1440 px viewport the margins are 72.5 px [M] |
| Full-width backgrounds | Yes: each `section` is full-bleed; content sits in the wrapper [M] |
| Section widths | One container system. Panels (ABDM, form band) use the full 1263–1280 px; text blocks inside use narrower max-widths (hero lead 887, dev lead 804) [M] |
| Patterns | Centred hero; split text-left / cards-right (Outcomes); header row + tab control + 2-column panel (Solutions); header row + stacked panels (ABDM); centred header + 3 equal cards (Dev); centred header + 4 equal columns (How it connects); 2-column card with form (Early access) [O] |
| Columns | Outcomes cards: 1 col at ≤430 (269–379 px wide), 2 cols from 768 (348 px each) [M]. Dev cards: 3 col at desktop [O] |
| Grid gaps | Footer grid gap 30 px [M]. Other gaps not read (class names did not resolve); card gaps in Outcomes look like 40–45 px [E] |

### Tailwind translation [R]
```
container   : mx-auto w-full max-w-7xl px-[18px] lg:px-16      (7xl = 1280 px, measured)
split       : grid grid-cols-1 lg:grid-cols-[minmax(0,400px)_1fr] gap-10 lg:gap-12 items-center
cards 2x2   : grid grid-cols-1 sm:grid-cols-2 gap-5 lg:gap-10
cards 3     : grid grid-cols-1 md:grid-cols-3 gap-6
steps 4     : grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10
```
Zoho's section-by-section widths are otherwise uniform, so a single container is justified; there is no reason to add exceptions.

---

## 8. Typography

Measured at ≥1280 px unless noted (Zoho Puvi).

| Element | Reference desktop | Reference mobile (≤430 px) | Recommended ZoroCare (DM Sans) [R] |
|---|---|---|---|
| Hero H1 | 42 / 50.4 px Bold, ls −2.82 px | 27 / 32.4 px | 27 → 30 → 34 → 42 px, weight 800, lh 1.2, ls −0.02 em |
| Section H2 (large) | 45 / 56.25 px ExtraBold, ls −0.94 px (Solutions, Dev); 49 / 58.8 (How it connects) | 25 px (Outcomes measured) | 28 → 36 → 44 px, weight 800, lh 1.2, ls −0.02 em |
| Section H2 (compact) | 32 / 40 px ExtraBold (Outcomes, ABDM); 37.7 / 39.6 (form band) | 25 px | 25 → 30 → 32 px |
| Subheading (panel H3) | 30–37.6 / 35.7–43.2 px SemiBold–Bold, ls −0.4 to −0.94 px | not measured | 24 → 28 → 32 px, weight 700 |
| Card heading | 20 / 22–24 px SemiBold, ls −0.4 px; 22.5 / 26.25 Bold (dev cards) | same | 18 → 20 px, weight 600 |
| Lead paragraph | 18 / 28–32 px Regular (20 / 30 in hero) | not measured | 16 → 18 px, lh 1.6; hero 18 → 20 |
| Body | 16 / 22–26 px | same | 15 → 16 px, lh 1.55 |
| Caption | 11–12 px | same | 12 px (never below 12) |
| Navigation | 15 px Regular | n/a | 15 px, weight 500 |
| Button text | 15–17 px SemiBold/Medium | 16 px | 15 → 16 px, weight 600 |

Notes
* Zoho uses **several H2 sizes** (32, 37.7, 45, 49 px) rather than one scale. ZoroCare should reduce this to two (large and compact).
* Heading max-width is controlled by forced line breaks and column width, not by `max-width: ch`.
* Colours: headings are near-black or `#282D3F` / `#2D3245` (a blue-tinted slate); body `#15171E`–`#3D4350`; on dark, pure white [M].
* **Can ZoroCare's existing font do it?** Yes. ZoroCare uses **DM Sans** (variable, 100–1000, Google Fonts) [Z], which covers all five Puvi weights (400, 500, 600, 700, 800). No paid font is needed. The repository also contains `public/fonts/sfpro.otf`; its use and licence should be confirmed before any reliance on it.

---

## 9. Colour system and backgrounds

| Role | Zoho value [M] | Use |
|---|---|---|
| Light section background | `#F5F8FF` | Hero, Solutions, Dev, product header, form card |
| Dark section background | `#0C1840` | Outcomes, ABDM, How it connects (with blurred violet/blue glows [O]) |
| White | `#FFFFFF` | Early-access section, sticky header, form card |
| Footer | `#262626` | Footer only |
| Primary action | `#E42527` | Hero primary, header CTA, form CTA |
| Secondary action | `#3B4E83` | Hero secondary |
| In-section action | `#2755DC` | Tab active state, ABDM buttons |
| Heading / body | `#000` / `#15171E`, `#1B1D21`, `#242730`, `#282D3F`, `#2D3245`, `#3D4350` | Text on light |
| Borders | `#BECAE7` (tabs), `#D3D3F9` (form band), `#3B72D0` (eyebrow on dark) | |

Accent use is rare: red is reserved for CTAs, gradients appear only in headlines and icon tiles [O]. Colour separates sections; cards inside dark sections are slightly lighter navy with a faint border [O].

### ZoroCare colour adaptation [R] (existing tokens, no new brand colours)
Existing tokens [Z]: primary `#5301AB`, accent `#FD5800`, ink `#16002C`, light canvas `#F5F6F9`, surface `#FFFFFF`, text `#182230`, muted `#475569`, brand-soft `#F4EFFC`, dark canvas `#100C16`.

| Role | Token |
|---|---|
| Primary action | `--zc-primary` `#5301AB` (white text contrast ≈ 10.7:1, my calculation) |
| Secondary action | outline in primary, or `--zc-ink` fill |
| Page background | `--zc-bg` / `--zc-surface` |
| Alternate section | `--zc-brand-soft` `#F4EFFC` (the analogue of Zoho's `#F5F8FF`) |
| Dark section | `--zc-ink` `#16002C` (the analogue of `#0C1840`) |
| Heading / body / muted | `--zc-text`, `--zc-text-muted`, `--zc-text-subtle` |
| Borders | `--zc-border` |
| Interactive states | `--zc-primary-hover` `#43008A` |

Caution: the accent orange `#FD5800` with **white** text is only about 3.2:1 (my calculation) and fails WCAG AA for small text, so it should be used as a highlight or gradient end-stop, or with ink text, not as a white-text button fill. Final brand-token values should be re-read from the repository during implementation.

---

## 10. Spacing and rhythm

Measured:

* Section padding (top / bottom) at 1406 px: 178.5 / 130.8, 137.2 / 163.5, 123.2 / 141, 131.6 / 151.3, 122.2 / 156.1, 131.6 / 131.6 [M]. They scale with viewport: Outcomes top padding is 125 px at 768, 147 at 1024, 168 at 1280, 181 at 1440, 186 at 1920 and **166 px at mobile widths** (very large for a phone) [M].
* Heading to lead: 16 px (H2 margin-top after eyebrow 10 px); lead to buttons / content: 24–63 px [M].
* Tab control to panel: ~40 px [E].
* Card padding: dark panels 68–77 px top, 80–94 px sides; form wrapper 49 / 74 px; form card 40 px [M].
* Footer rows: icons row, then divider, then search, then legal, about 50–60 px apart [E].

### Recommended ZoroCare spacing system [R]
The Zoho values are generous. Because the brief rules out excessive whitespace, use a smaller, step-based scale:

| Token | Mobile | ≥768 | ≥1280 |
|---|---|---|---|
| Section padding Y | 64 px (`py-16`) | 96 px (`py-24`) | 120 px (`py-30`) |
| Section header → content | 32 px | 48 px | 56 px |
| Eyebrow → H2 | 12 px | 12 px | 16 px |
| H2 → lead | 16 px | 16 px | 20 px |
| Lead → button | 24 px | 28 px | 32 px |
| Card gap | 16 px | 24 px | 32–40 px |
| Card padding | 20 px | 24 px | 28–32 px |
| Gutter | 18 px | 18 px | 64 px (≥1024) |

---

## 11. Components

| Component | Measured / observed | ZoroCare equivalent [R] |
|---|---|---|
| Eyebrow pill | 34 px high, 1 px border, radius 7 px, tinted fill, 10 px ring icon + 13 px text [M] | `SectionEyebrow` |
| Gradient two-tone heading | gradient first phrase, neutral rest [O] | `SectionHeading` with a `highlight` prop; solid brand colour fallback |
| Outcome card (dark) | translucent navy, 1 px border, 44 px icon tile, H3 20 px, body 16 px, radius ≈24 [E] | `FeatureCard` (solid `--zc-surface-2`, **no blur**) |
| Segmented tabs | 712×60, radius 12, active fill, 0.25 s colour transition [M] | `SegmentedTabs` with proper `role="tablist"` |
| Panel with stage | dark rounded stage (radius 32 px) holding a UI illustration [M] | `ProductStage` with `ImagePlaceholder` |
| Large dark panel | radius 32 px, padding ≈ 70–90 px, blur 30 px, inset glow [M] | `FeaturePanel` (solid dark fill, no blur) |
| Illustrated card | white card, top illustration ≈ 378×180, H3 22.5 px [E][M] | `ServiceCard` |
| Step | 292×357 column, 90 px gradient circle, label, H3, body [M] | `StepItem` |
| Form card | radius 20 px, padding 40 px, 532 px wide [M] | existing contact form wrapped in `CtaFormCard` |
| Stat / logo wall / testimonial | **None present** | Do not add (§ no fabricated proof) |

---

## 12. Buttons and CTA system

| Button | Measured |
|---|---|
| Hero primary | `#E42527`, white, radius 10, 57 px high, 16 px SemiBold, ls −0.8 px, padding 0 31.5 0 24, circled-arrow icon left [M] |
| Hero secondary | `#3B4E83`, same shape, label "Request access to …" [M] |
| Header | `#E42527`, radius 10, 35 px high, 15 px Medium, padding 6 / 18 [M] |
| Tabs | 50 px high, radius 9, 16 px Medium, active `#2755DC`-style blue fill [M][O] |
| In-section | `#2755DC`, radius 9, 17 px Medium, padding 0 23.3 0 21 + arrow SVG [M] |
| Form submit | `#E42527`, radius 5, 15 px SemiBold, 45 px high, padding 10 / 30; appears faded until the form is valid [M][O] |
| Text link | blue, arrow glyph after text, 16–18 px [O] |

Radii are inconsistent (5, 9, 10 px). ZoroCare should use **one** radius (10 px) and **two** heights (56 px large, 40 px compact).

CTA placement: header (always visible once sticky), hero (two), ABDM panels, final form. Mid-page text links in Solutions. [O]

ZoroCare CTAs must use only actions that exist [R]: **Login / Sign up** (`/login`), **Explore Services** (`/service`), **Contact** (`/contact`), **View Packages** (`/packages`), **Smart Ring** (`/smart-ring`), **Family Care** (`/family-care`). No payment, booking or consultation action may be invented on the public pages.

---

## 13. Footer

* Container ≈ 1240 px, background `#262626`, white text. Contact email left with an envelope icon (17 px SemiBold), five social icons right, divider, centred search, legal row at 11 px with vertical separators, centred copyright 11 px [M][O].
* Mobile: stacks; height 436–456 px [M].

### ZoroCare footer [R]
Keep the existing footer's content [Z]: logo, link columns (Home, About Us, Contact Us / Services, Family Care / Smart Ring, Packages), the contact email (`care@zorocare.com`) and the copyright line. Adopt Zoho's **layout discipline** (one contact row, one icon row, one legal row, small type).
**Required before launch:** the existing footer's social links are `#` placeholders, the phone number (`tel:18001234567`) looks like a placeholder, and no Privacy Policy, Terms or Cookie page route exists in the router [Z]. These must come from ZoroCare; none should be invented. Zoho's search field is not required.

---

## 14. Animation and interaction

| Item | Finding |
|---|---|
| Page load | Hero content is visible immediately; the diagram is static SVG [O] |
| Scroll reveal | Wrappers use `animated` classes; the **How it connects** section stayed blank until scrolled into view [O][M]. Durations and easing could not be read (computed `all 0s` after completion) |
| Hero diagram | Dashed arcs, chips; no motion observed [O] |
| Spark | CSS keyframes `zwc-hic-spark-intro` 4 s and `zwc-hic-spark-run` 5.2 s travel along the connectors [M] |
| Tabs | background-color / color 0.25 s ease [M]. Panel switch behaviour (fade vs cut) was not verified |
| Nav links | all 0.4 s ease-in-out [M]; dropdown opens on click [O] |
| Buttons | Hover colour change was **not** detected in one probe (background stayed `#E42527`, no transform, no shadow) — inconclusive [M] |
| Sticky header | switches state without visible animation [O] |
| Reduced motion | No `prefers-reduced-motion` rules were found in readable stylesheets (cross-origin sheets are unreadable, so this is inconclusive) [M] |

### Recommendation [R]
* Use CSS only plus one `IntersectionObserver` hook: opacity 0 → 1 and translate-y 16 px → 0, 400–500 ms, ease-out, once only. No GSAP, Lenis or Framer dependency.
* Tab and nav transitions 250 ms, hover 150–200 ms.
* Honour `prefers-reduced-motion` (disable reveal and the spark).
* Keep the "spark along the connector" optional; the section works without it.

---

## 15. Responsive analysis (measured via same-origin iframes)

Overflow: **none** at any of the nine widths (document width = viewport minus scrollbar) [M].

| Width | H1 | Hero height | Header | Burger | Hero buttons | Outcome cards | Footer |
|---|---|---|---|---|---|---|---|
| 1920 | 42 / 50.4 | 998 | 199 | no | 191×57, 303×57 | 340 px, 2×2 right of text | 304 |
| 1440 | 42 | 987 | 199 | no | same | 340 px, 2×2 | 304 |
| 1280 | 42 | 906 | 199 | no | same | 340 px, 2×2 | 304 |
| 1024 | 34 / 40.8 | 767 | 199 | no | same | 428 px, 2 cols below the text | 333 |
| 768 | 30 / 39 | 639 | 179 | no | same | 348 px, 2 cols | 330 |
| 430 | 27 / 32.4 | 688 | 119 | **yes** | 185×52, 298×52 | 379 px, 1 col | 436 |
| 390 | 27 | 697 | 119 | yes | 185×52, 298×52 | 339 px, 1 col | 436 |
| 375 | 27 | 692 | 119 | yes | 151×52, 264×52 | 324 px, 1 col | 436 |
| 320 | 27 | 719 | 119 | yes | 151×52, 264×52 | 269 px, 1 col | 456 |

Breakpoint behaviour: the gutter changes from 18 to 63 px between 768 and 1024; the headline is fluid (four steps); the header hamburger appears between 430 and 768; Outcomes switches from side-by-side text and cards (≥1280) to stacked text over a 2-column grid (768–1024) to one column (≤430).

Visual check at ~406 px (real window): hero stacks into centred headline, lead, two full-width buttons, small chips below; the bottom-left hamburger opens the popover menu (§5).

**Not measured:** section-by-section layout at the other widths beyond the values above (Solutions panel stacking, ABDM panel internals, How-it-connects stacking, form band stacking). These responsive recommendations are **inferred** from the common patterns.

### Responsive matrix

| Component | Desktop | Tablet | Mobile | Recommended implementation [R] |
|---|---|---|---|---|
| Header | 68 px, inline nav | same | 56 px, hamburger | existing navbar, sticky, height tokens above |
| Hero | centred, diagram below | same, smaller | stacked, chips as pills | `HeroSection` with fluid H1 |
| Content sections | split text / cards | stacked | stacked | `grid lg:grid-cols-…` |
| Service cards | 3–4 columns | 2 | 1 | `ServiceCard` grid |
| Images | fixed ratios | scale | full width | `ImagePlaceholder` with aspect-ratio |
| CTA sections | 2-col card | stacked | stacked | `CtaFormCard` |
| Footer | rows | rows | stacked | existing footer restyled |

---

## 16. Accessibility observations (reference)

Checked by script, not by keyboard walk-through:

* `lang="en"`; two skip links ("Skip to product menu", "Skip to main content"), off-screen until focused [M].
* Landmarks: header, main, footer present; **no `<nav>`** [M].
* Headings: one H1, H2 per section, H3 for cards; clean hierarchy [M].
* Images: 86 in `main`, none missing `alt`, 3 intentionally empty [M].
* Contrast (my calculation from the measured colours): white on `#E42527` **4.57:1** (just passes AA for normal text), white on `#2755DC` 6.14:1, white on `#3B4E83` 8.07:1, body `#15171E` on `#F5F8FF` 16.8:1.
* Tab control lacks `role="tab"` / `aria-selected` [M].
* Targets: hero buttons 57 px, tabs 50 px, header CTA 35 px (below the 44 px guideline), footer legal links 11 px text on a 12 px line [M].
* Not verified: visible focus indicators, keyboard operation of the dropdowns, screen-reader behaviour, motion preferences.

### Recommendations for ZoroCare [R]
Use real `<nav>`, `role="tablist"`/`tab`/`tabpanel` with `aria-selected`, 44 px minimum targets (header button 40 px high with 44 px hit area), visible focus rings in `--zc-primary`, `prefers-reduced-motion` support, and text contrast ≥ 4.5:1 (do not put white text on `#FD5800`). Do not claim compliance from this inspection.

---

## 17. Hover and focus (limited)

Only one hover probe (hero primary button) and the dropdown open/active states were observed. Hover colours, focus rings and disabled states for tabs and cards were **not verified**. Implementation should define them from ZoroCare tokens.

---

## 18. Design decisions that should not be copied literally

| Zoho treatment | Why ZoroCare should change it |
|---|---|
| Translucent blurred cards (`backdrop-filter: blur(30px)`) | The brief excludes glassmorphism; use solid dark surfaces with a 1 px border |
| Gradient text on every heading | Keep it to the hero and at most two other headings; provide a solid-colour fallback |
| Four different H2 sizes | Reduce to two |
| Letter-spacing −0.067 em on H1 | Use −0.02 em |
| 166 px section padding on phones | Use 64 px |
| Floating bottom-left hamburger | Keep ZoroCare's top-right hamburger |
| Red CTA | Use ZoroCare primary `#5301AB` |
| Three-tier header | Single bar |

---

## 19. Reference-to-ZoroCare section mapping

| Reference section | Observed pattern | ZoroCare content | Required assets | Layout notes |
|---|---|---|---|---|
| Header | 3 tiers; product header sticky | Existing navbar, links, Login | logo only | single bar, 68/56 px |
| 1 Hero | centred H1, lead, 2 CTAs, ecosystem diagram, value strip | ZoroCare positioning (approved copy), CTAs to `/login` and `/service` | hero diagram SVG, 3 strip icons | diagram 810×452 |
| 2 Outcomes (dark, 4 cards) | split text + 2×2 cards | "What ZoroCare brings together": four service benefits drawn from the existing services | 4 icons 44×44 | solid cards |
| 3 Solutions (tabs) | segmented tabs + text/stage panel | Tabs by audience that already have portals: individuals and families, corporates, insurance partners **(approval needed)**, or by service group | 3 product-screen illustrations | panel 663×450 stage |
| 4 ABDM (two dark panels) | large panels with mini UI | **Not applicable as compliance** (no verified ZoroCare compliance claim). Layout reused for **Family Care** and **Smart Ring**, which already have public pages | 2 panel illustrations | solid dark panels |
| 5 Developers (3 cards) | illustrated cards | **Service overview cards** grouped from the ten services (4 cards) | 4 card illustrations (378×180) | 2×2 or 4-up |
| 6 How it connects | 4 steps with connectors | "How ZoroCare works" four steps (approved copy) | 4 step icons, 3 connectors | 4 columns → 1 |
| 7 Early access (form) | card with headline + form | Contact enquiry card using the **existing** `/contact` form | none | 2-col card |
| Footer | contact, social, legal | Existing footer, restyled | social icons | rows |

Not carried over: statistics, logo wall, testimonials, ratings. See §20.

---

## 20. Findings about the existing ZoroCare public website [Z] (read-only)

These are not design findings but they affect the redesign; they require ZoroCare's decision.

| Finding | Where | Concern |
|---|---|---|
| Counters "1M+ Consultations", "2000+ Expert Doctors", "500+ Partner Hospitals", "98% Happy Families" | `Hero.tsx` | Unverified statistics |
| "Trusted by 1M+ Families", "4.8/5 (25K+ Reviews)" with placeholder avatars (`i.pravatar.cc`) | `Hero.tsx` | Unverified, third-party placeholder images |
| Partner names: Apollo Hospitals, MAX Healthcare, Manipal Hospitals, Thyrocare, Metropolis, STAR Health | `TrustAndPartners.tsx` | Third-party partners shown with no evidence of partnership |
| Four named testimonials (e.g. "Priya S.", "Rahul Mehta") | `TrustAndPartners.tsx` | Possibly fictional |
| Unsplash photography (≈17 references) | `Hero`, `Services`, `HealthTips`, `HealthcareServices` | Licence and permanence not verified |
| Service list: Doctor Consultation, Pharmacy, Diagnostics, Home Healthcare, Elder Care, Mental Wellness, Nutrition & Wellness, Chronic Care, Insurance Support, Emergency Care | `Services.tsx` | Does not match ZoroCare's ten confirmed services; includes services not in the product |
| Social links `href="#"`; phone `tel:18001234567` | `Footer.tsx` | Placeholders |
| No Privacy / Terms / Cookie routes | `AppRoutes.tsx` | Missing legal pages |
| `public/IndiGo-logo.avif` | `public/` | A third-party logo; use unknown |
| Health-tips articles with generic titles | `HealthTips.tsx` | Need approved content or removal |

All of these are marked **"requires approved ZoroCare content"** in the blueprint and none is reused in the design as fact.

---

## 21. Research limitations (summary)

* Desktop computed values were read at a 1406 px viewport; other widths via iframe emulation (geometry and key styles only, no visual capture).
* Gradient colour stops, translucent card fills, card radius and padding in Sections 2 and 5, and the scroll-reveal timing were not measured.
* Hover/focus/keyboard behaviour mostly unverified; tab panel transitions not verified; ABDM buttons not visible at capture.
* Other Zoho pages (MedScribe, CRM) and the Customers/Partners/Resources menus were not inspected.
* No performance, Lighthouse or Core Web Vitals figures were collected.
* Screenshots are not embedded.
