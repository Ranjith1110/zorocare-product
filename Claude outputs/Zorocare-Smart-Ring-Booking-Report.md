# ZoroCare: Smart Ring Booking Module Report

- **Scope:** User portal, Smart Ring module only (`/user/smart-ring`, same route).
- **Not committed or pushed.**
- **Untouched:** `server/`, the database, auth, permissions, routes, navbars and the bottom navigation.
- **Date:** 2026-12-06

What each label means:

- **Verified:** measured in Chromium via Playwright. API responses came from local test fixtures in the test harness; nothing was added to app code.
- **Not tested:** listed in §17.

---

## 1. Booking flow summary
Before this change, "Book a Smart Ring — ₹7,999" opened an inline panel. That panel had several problems:

- a hard-coded address
- a card/UPI/net-banking picker
- a "Pay & Book Now" button that pretended a payment happened
- an order tracker showing "Order Confirmed" and "Expected in 3–5 business days" with nothing behind them

The same button (same price) now opens a four-step booking modal: For Whom? → Ring Size → Delivery Location → Payment.

- **Confirm Booking** saves a booking request on this device and shows a confirmation screen.
- **View My Order** closes the modal, scrolls to **Your Smart Ring Order** on the same page and moves focus to it.

The order section shows the booking details and a seven-stage status timeline. Payment stays **Pending** and the order stays **Pending Confirmation**.

## 2. Four-step modal (`SmartRingBookingModal.tsx`)
**Header.** "Book a Smart Ring", the subtitle and a close button.

| | Step indicator |
|---|---|
| Tablet and desktop | Labelled indicator (① For Whom? ── ② Ring Size ── ③ Delivery ── ④ Payment). Completed steps are filled #5301AB with a checkmark, the current step has a brand ring, and upcoming steps are neutral. |
| Phones | A compact header with a back arrow, close button, "Step 2 of 4 · Ring Size" and a 4-segment progress bar |

**Footer buttons:**

- Step 1: Cancel, Continue
- Steps 2–3: Cancel, Back, Continue
- Step 4: Cancel, Back, Confirm Booking
- Confirmation: View My Order

On phones the footer is a sticky bar with one full-width primary action. Back moves to the header, and step 4 shows the total payable next to Confirm Booking.

**Validation:**

- Steps 1–2: Continue stays disabled until a selection is made.
- Step 3: Continue checks the form and only moves on when every field is valid (§5).

**Behaviour:**

- All entered data is kept when moving back and forth, including through the Edit links on step 4.
- **Dialog behaviour** reuses the existing `ModalA11y`: dialog semantics, a focus trap, Escape, scroll lock, and focus returned to the button that opened it.
- **Focus** moves to each step's heading on every step change.
- **Discard confirmation:** closing (X, Cancel, Escape or the backdrop) after anything has been entered asks "Discard this booking?" (Keep editing / Discard). With nothing entered, it closes straight away.
- **Size guide:** the existing size guide opens on top of the booking modal without a second scroll lock. Focus returns to "View Ring Size Guide" when it closes.
- **Layout:**
  - Desktop: centred dialog, up to 760px wide and 720px tall, with the body scrolling inside it.
  - Tablet: the same dialog, sized to the screen.
  - Phones: full screen above the bottom navigation, with safe-area padding.
  - Short landscape screens: compact header and footer.

## 3. Recipient selection (step 1)
- **"Myself"** uses the signed-in user's saved profile (`user_data`: name, phone, email) and is shown as "Self".
- **Family members** come from the **existing** `GET /api/user/dependents` endpoint, the one the Family page already uses. Nothing is hard-coded and no new API was added.
  - Each card shows initials (or the dependent's avatar), name, relationship and age.
  - There's a loading skeleton, an error state with Retry, and an empty state: "No family members added yet…"
- **Selection:** radio-style cards built on real radio inputs (one recipient per booking), with a visible check, a selected highlight and a keyboard focus ring.

## 4. Ring size (step 2)
- **Product card:** the existing product image, name and price.
- **Sizes 6–11** with the circumferences from the existing size guide (51.9–64.6 mm), unchanged.
  - Both the size picker and the guide now read one shared list, so they can't drift apart.
  - Each size has selected, hover, keyboard-focus and dark-mode styles.
  - There's no stock data, so no size is disabled.
- **View Ring Size Guide** opens the existing guide (instructions unchanged). Picking a size in the guide selects it in the booking.
- **No default size:** the old panel pre-selected size 9, so a size had to be chosen deliberately.

## 5. Delivery form (step 3)
**Fields:**

- Recipient full name
- Mobile number
- Alternate mobile (optional)
- Email (optional)
- House/flat/building no.
- Street or area
- Landmark (optional)
- City
- State (a list of India's states and union territories)
- PIN code
- Country: fixed to India, because the product is priced in ₹ and nothing else in the app supports other countries
- Address type: Home / Work / Other

**Prefill:** name, phone and email come from the selected recipient. Switching recipients updates only the fields you haven't edited. The note "Changes here apply to this delivery only; profiles aren't updated" is shown, and no profile is changed.

**Validation** (inline, no browser alerts):

- **Mobile:** 10 digits starting 6–9; a +91 or leading 0 is accepted.
- **Alternate mobile:** valid, and different from the main number.
- **Email:** checked only if filled in.
- **PIN code:** 6 digits, not starting with 0.
- **Required fields:** all of them must be filled.
- **Error messages:** each sits under its field, linked with `aria-invalid` / `aria-describedby`. The first invalid field gets focus, and a polite live region announces "N fields need attention".

**Saved addresses:** the project has no saved-address feature, so it's the form only. The old hard-coded Anna Nagar address was removed.

## 6. Payment placeholder (step 4)
- **Product summary:** image, name, size, Qty 1 and the existing ₹7,999.
- **Booking summary:** recipient and relationship, size, delivery name, mobile, full address and address type. Each section has an **Edit** link back to its step.
- **Price summary:** Smart Ring price and Total payable only. No delivery charges, taxes or discounts exist in the code, so none are shown.
- **Payment panel:**
  - **Payment Pending** status.
  - Message: "Online payment isn't available yet, so no payment details are collected. Your booking request will be recorded. Payment integration will be available soon."
  - No card, UPI or bank fields, no payment gateway, no simulated success, no "Paid" status and no transaction ID. The old payment-method picker was removed.

## 7. Booking confirmation
- Success check, with the heading **Smart Ring Booking Request Created**.
- Booking reference, recipient, size, total payable, **Payment: Pending** and **Booking: Pending Confirmation**.
- The message you specified ("…has been saved on this device…").
- **View My Order** closes the modal and brings the order section into view (an instant jump when reduced motion is on).
- **Duplicates:** prevented with a guard that ignores repeat clicks. Three rapid clicks created exactly one record (Verified). Each record also has a unique reference, and the save never overwrites an existing one.
- **References** look like `ZR-BKG-20261206-7Q4K`: the date plus a random suffix from `crypto.getRandomValues`. They're labelled "Booking reference", never an order or payment ID.

## 8. Your Smart Ring Order (`SmartRingOrderSection.tsx`)
- **Header:** booking reference, booking date and time, and **Pending Confirmation** / **Payment Pending** badges.
- **Notice:** "This is a booking request saved on this device only. It hasn't been sent to ZoroCare yet, and no payment has been taken."
- **Three compact blocks:**
  - Product: image, name, size, quantity, price, total.
  - Booked for: initials, name, relationship.
  - Delivery: name and address type, mobile, full address.
  - They sit 3 across from 768px and stacked on phones.
- **More than one booking:** a small switcher lists each request (recipient · size). Earlier bookings stay visible and are never replaced.
- **Hero button:** reads "Book Another Ring" once a booking exists.

## 9. Order tracking timeline
Seven stages: Booking Request Created → Payment Confirmation → Order Confirmed → Processing → Shipped → Out for Delivery → Delivered.

**Initial state** (Verified):

| Stage | State | Shown as |
|---|---|---|
| Booking Request Created | Completed | "Saved on this device" |
| Payment Confirmation | Pending | "Awaiting online payment" |
| Order Confirmed | Pending | "Awaiting confirmation" |
| Processing → Delivered | Upcoming | – |

**Rules:**

- States come only from the record's own `payment.status` and `orderStatus`, through `getSmartRingTimeline()`.
- There are no timers and no automatic advancing.
- No tracking numbers, couriers or delivery dates appear. The test checks for these words.

**Styling:**

- **Layout:** horizontal with connecting lines from 1024px, vertical below.
- **Icons:** completed is a filled brand dot with a check, pending is an amber ring with a clock, upcoming is a neutral numbered circle.
- **Screen readers:** each state is also given in text.

## 10. Booking persistence (`smartRingBooking.ts`)
- **Storage:** the same mechanism the module already used (`sessionStorage`), now **scoped per user** under `user_smart_ring_bookings:<userId>`. It survives a page refresh but not closing the tab, and every login already clears it.
- **Isolation:** another user ID sees no bookings (Verified).
- **Saving:** a new booking is always appended, never overwrites another, and duplicate IDs are ignored (Verified: two bookings, both kept).
- **Bad data:** malformed JSON or entries are skipped without errors (Verified). If saving fails (storage blocked, or no user ID), the modal shows an inline error and stays on step 4. Nothing is lost silently.
- **Old record:** a booking from the old panel (`user_smart_ring_order`) is still shown, converted to the new format and marked Pending. The old key isn't deleted.
- **What's stored:**
  - Recipient: name, relationship, type.
  - Product: name, size, quantity, unit price.
  - Delivery address and contact.
  - Total amount and statuses.
  - No avatars, tokens or payment details (Verified: no card/UPI/CVV/token/password keys).
- **Structure:** your suggested `SmartRingBooking` structure, plus a `source: 'this-device'` field. Status types already include the values a future API will need (Paid, Order Confirmed … Delivered).

## 11. Screenshots (sent with this report)
| File | Shows |
|---|---|
| `Ring-Booking-Phone-Light.png` / `Ring-Booking-Phone-Dark.png` | 390px: every step, validation, confirmation and Your Order |
| `Ring-Booking-Desktop-Light.png` / `Ring-Booking-Desktop-Dark.png` | 1280px: steps 1–4 |
| `Ring-Booking-Tablet.png` | 820px: delivery, review, confirmation |
| `Ring-Order-Desktop-Light.png` / `Ring-Order-Desktop-Dark.png` | Order section with the horizontal timeline |
| `Ring-Booking-Interactions.png` | Page button, size guide over the booking, discard confirmation, landscape 844×390 |

## 12. Files (on your machine; nothing else changed)
| File | Change |
|---|---|
| `client/src/components/user/UserSmartRingCom.tsx` | Modified: −341 / +84 lines. The inline booking panel, fake success banner, payment-method picker, hard-coded address and old tracker are replaced by the modal and order section. Price and sizes now come from one shared source. The hero button uses dark text on the orange (§15). The dashboard, metrics, device connection, sync, size-guide content and sample-data labels are unchanged. |
| `client/src/components/user/SmartRingBookingModal.tsx` | **New** (917 lines): the four-step modal. |
| `client/src/components/user/SmartRingOrderSection.tsx` | **New** (206 lines): Your Smart Ring Order section and timeline. |
| `client/src/components/user/smartRingBooking.ts` | **New** (234 lines): product constants, the `SmartRingBooking` type, timeline logic and per-user storage. It's a separate `.ts` file because the project's lint rule (react-refresh) flags helpers exported from component files. |

No CSS, theme, navbar, layout, route or other module files changed. No dependencies were added.

## 13. Build, TypeScript and lint
- `tsc -b`: **passes**.
- `vite build`: **succeeds**. The existing chunk-size warning is unchanged.
- ESLint: **175 errors and 3 warnings, identical per file and per rule to the baseline.**
  - The three new files have **zero** findings.
  - The one Smart Ring finding is the existing `set-state-in-effect` in the device-connection effect, which was there before.

## 14. Responsive testing (Verified, Chromium)
**Full end-to-end flow.** 59–60 checks per run, every run 100% pass, 712 checks in total. Sizes and themes:

| Width | Light | Dark |
|---|---|---|
| 320×640 | ✓ | ✓ |
| 390×844 | ✓ | ✓ |
| 640×900 | ✓ | – |
| 820×1180 | ✓ | ✓ |
| 844×390 landscape | – | ✓ |
| 1024×768 | – | ✓ |
| 1280×800 | ✓ | ✓ |
| 1920×1080 | ✓ | – |

Each run covers:

- the button and price
- opening, scroll lock, Escape and focus restore
- dependents
- discard confirmation
- the size guide over the booking
- validation
- prefill
- Back/Edit keeping data
- the summary
- triple-click on Confirm
- stored statuses
- View My Order focus and scroll
- timeline content
- refresh persistence
- a second booking appended
- user isolation
- malformed storage
- no page errors

**Every step at all 13 requested widths**, in light and dark (26 runs, all OK): 320, 360, 375, 390, 430, 640, 768, 820, 1024, 1180, 1280, 1440, 1920.

- **Dialog checks:** nothing outside the panel, no clipped step indicator, the dialog doesn't scroll as a whole, the header stays on screen, and the footer is fully visible and on top (not under the bottom nav).
- **Size and page checks:** no targets under 36px (main actions are 44–48px), and no page overflow.
- **Timeline:** vertical below 1024px, horizontal from 1024px.

**Contrast** (WCAG AA, every visible text element in the modal and order section, light and dark at 390 and 1280): **0 failures**.

**Bugs these tests found and fixed:**

- Continue on step 2 could skip step 3. React reused the button as it turned into the form's submit button.
- Hidden radio and status elements made the whole dialog scroll on phones.
- Fieldsets stretched to their content width at 320px.
- Switching recipients didn't refresh the prefilled contact details.
- Amber "Pending" pills were 3.9:1 in light mode.

## 15. Light, Dark and System mode
- Everything uses the existing tokens (`surface`, `line`, `fg-*`, `primary` #5301AB/#43008A, `brand`, `warning`, `danger`, `success`). There are no hard-coded white backgrounds or black text.
- **Checked visually in both themes:** modal, step indicator, cards, size buttons, inputs, selects, validation, summary, badges, timeline, confirmation, discard dialog.
- **System mode:** uses the same `html.dark` class mechanism, so it follows these results; it wasn't run separately this time.
- **Orange button:** the existing "Book a Smart Ring — ₹7,999" button now uses `#16002C` text on the unchanged #FD5800, about 6.1:1 (white was 3.2:1).

## 16. Deferred backend and payment work
1. **Orders API** (for example `POST/GET /api/user/smart-ring/bookings`). Replace `loadSmartRingBookings` / `saveSmartRingBooking` with calls returning the same `SmartRingBooking` shape. Server-issued IDs replace the local reference. Validate the address and price on the server; never trust the client total.
2. **Payment gateway.** Create the payment order on the server, verify the signature or webhook on the server, then set `payment.status = 'Paid'`. The timeline marks Payment Confirmation complete automatically.
3. **Fulfilment statuses** (Order Confirmed → Delivered) from the backend or courier. Tracking details can be added to the order section once real data exists.
4. **Delivery charges, taxes and discounts**, if any, should come from the server. The price summary has room for extra rows.
5. **Saved addresses**, if wanted, need their own API.
6. **Local cleanup.** Clear the local `user_smart_ring_bookings:*` and legacy keys once server records exist.

## 17. Limitations and untested functionality
- **Only Chromium was tested.** Safari/WebKit, Firefox and real iOS/Android devices were not. The on-screen keyboard, safe-area insets and `dvh` were checked only as CSS.
- **Not tested against your real backend.** Dependents came from test fixtures shaped like the server's response, which I read but didn't change.
- **Screen readers:** semantics were checked in code and by role/label queries. No screen reader was used.
- **Storage scope:** bookings last only for the browser tab, because sessionStorage is the module's existing mechanism and logins clear it. They are not shared across devices or tabs. This is deliberate until the backend exists.
- **Country:** fixed to India.
- **Size availability:** not modelled, so no size is disabled.
- **Landscape phones:** the form area in the booking modal is small (about 170px tall on an 844×390 screen). It scrolls correctly.
- **Images:** loaded normally in these tests.
- **Readiness:** this is frontend work. Payment, order creation and the backend issues from the earlier audit remain open, so the feature is not production-ready.

## 18. What stays unchanged
- **Backend and data:** `server/` unchanged (`git status --porcelain server` is empty on your machine); no database or API contract changes; no new endpoints. The only API call used is the existing read-only `GET /api/user/dependents`.
- **Auth and routing:** authentication, authorization, permissions, routes, navbars, the bottom navigation and the theme system are unchanged.
- **Other modules:** unchanged.
- **Write-back integrity:**
  - Before writing, your client sources matched the previous write-back (`9a788961…`), and I confirmed `UserSmartRingCom.tsx` was unedited before replacing it.
  - After writing, they match the tested build (`0b48eefd…`).
