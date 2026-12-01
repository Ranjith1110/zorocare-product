# Zoro Care Member Portal

## Setup

Use the existing member login, PostgreSQL role and frontend API URL. Back up and verify the target, then apply pending migrations through [003_member_catalogue_booking.sql](migrations/003_member_catalogue_booking.sql) in ascending order. The schema requires PostgreSQL 15 or later. Keep DB_INITIALIZE=false for ordinary startup. Run npm run dev from the server directory and run npm run dev from the client directory in a second terminal. The existing server integration suite creates synthetic data only when configured with its isolated test socket.

Configure approved service catalogues through a privileged operational process. The member API has read access to published offerings and enabled future slots. New offerings and slots default to unpublished and disabled. There is no automatic seed or price import. Prices are integers in INR minor units. The General Physician branch uses the option label General Physician. Other teleconsultation labels are shown under Speciality Consultation. Appointment times are stored as timestamp with time zone and displayed in the browser's local time zone.

Use request_only only when an approved team can confirm the requested slot and payment, if applicable, is arranged separately. A slot supports one active request. payment_required displays the price and waits for a configured payment integration. MEMBER_LAB_REQUESTS_ENABLED controls the older Home Sample Collection preference flow separately. The optional public ambulance contact is configured on the client using VITE_MEMBER_AMBULANCE_PHONE and VITE_MEMBER_AMBULANCE_LABEL. Supply a verified number and its region or provider label.

## Member API

Send the existing bearer token. The session must identify an active member. Service permissions and dependent ownership are checked on the server.

| Method and path | Request | Response |
| --- | --- | --- |
| GET /api/member/offerings | service query parameter | Published service offerings with option label, description, provider, location, currency, quoted amount and booking policy |
| GET /api/member/offerings/:id/slots | Published offering UUID | Enabled future times with ID and timestamp, excluding reserved times |
| POST /api/member/catalogue-requests | offeringId, slotId, dependentId (null for self), expectedAmountMinor, requestKey | 201 with reference and pending_confirmation for a new request, 200 with the same reference for an identical replay |
| GET /api/member/history/summary | beneficiary query parameter (self by default) | Counts by status for the authorized beneficiary |
| GET /api/member/history | Existing beneficiary, service, status, date and page filters | Home collection and catalogue booking summaries |
| GET /api/member/history/:reference | Booking reference | Authorized booking snapshot with quote and payment status |
| POST /api/member/history/search | Existing history filters with search text in the JSON body | Paginated matching records |

A changed quote, occupied slot, mismatched submission key or invalid time returns 409. A payment-required offer returns 503 at submission until a gateway is connected. No member endpoint accepts a payment or fulfilment status from the browser.

## Integration requirements

| Area | Integration work required |
| --- | --- |
| Payments and invoices | Create checkout from a server-authoritative quote. Bind a provider session to the booking and amount. Verify provider signatures and process notification IDs idempotently. Update payment state separately from appointment state. Deliver an invoice or receipt only after reconciliation. |
| Appointment operations | Publish approved clinic, provider, plan, fee and time data. Process confirmation, cancellation and completion through an authorized provider or staff workflow. The request timestamp is a requested appointment time until confirmed. |
| Ambulance | Connect a verified dispatch operator with an urgent handoff process and trusted assignment and arrival events. Keep the public emergency contact visible. The member portal currently accepts no dispatch request. |
| Insurance and sponsored benefits | Connect an approved broker or insurer feed for plans, policy issuance and documents. Verify policy dates, beneficiary eligibility, available limits and copayments server-side. Reserve or redeem benefits atomically, keyed to the booking, after the supported eligibility check. |
| Smart Ring | Obtain a supported hardware SDK, authorized pairing and readings, and a product fulfilment feed for order, shipment and delivery status. |
| Reports and notifications | Connect an authorized report source and private object storage with audited, beneficiary-scoped access. Add transactional notifications through an approved delivery provider once the underlying events are verified. |
| Subscription and My Plan | Connect the source of verified entitlements and clarify renewal, cancellation and billing terms. |

## Dashboard photography

The built-in ImageGen tool created four assets saved in [client/public/member](../client/public/member). The ambulance prompt requested a square healthcare catalogue photograph of a white unbranded ambulance with restrained red detailing beside a modern clinic entrance, from a three-quarter angle and without readable markings. The other three prompts requested square editorial photographs of an ivory dental model with a polished mirror on a blush tray, navy glasses and a phoropter in a softly lit blue optometry room, and a cobalt clipboard with an abstract blank clinical form and colored rules. The prompts emphasized centered subjects, small-size legibility, soft light, clean pastel backgrounds and no logos, lettering, watermarks, numbers or interface overlays. The report illustration contains no patient data.
