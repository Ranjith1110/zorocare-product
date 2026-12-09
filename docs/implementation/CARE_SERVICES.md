# Instant Doctor Consultation and Order Medicine

ZoroCare now has a shared, database-backed Service Management workspace for Super Admin and Admin, a Doctor portal in the existing SPA, and User entry points under Your Benefits and History. The medicine administration workspace keeps Overview, Medicals, Medicine Ordered, Reports and the original Settings section. Order history is available through Medicine Ordered and My orders.

## Start and migrate

Use an existing ZoroCare schema and a separate account authorized to apply migrations. Build the server before running the explicit migration command. The SQL files must be shipped alongside the server's dist directory.

```sh
cd server
npm run build
npm run migrate:care
```

The migration runner uses a database advisory lock, a transaction and a checksum ledger. It does not run at server startup. Migration 001 defines the new care tables and their relationships. Migration 002 records an authorized dependent on a consultation booking. The existing ZoroCare initializer remains responsible for legacy schema bootstrap. New foreign keys prevent hard deletion of source accounts or bookings referenced by clinical or order history. Verify backup and restore procedures in staging before applying the migration to any existing deployment.

| Configuration | Behavior |
|---|---|
| `JWT_SECRET` | Required account and room signing secret. Existing sessions must sign in again because the account JWT audience and principal claims changed. |
| Existing `DATABASE_URL` or `DB_*` variables | PostgreSQL connection for the normal server and the explicit migration runner. |
| Existing `VITE_API_URL` and `FRONTEND_URL` | SPA API base URL and CORS origin. HTTPS is required for media capture outside localhost. |
| `CARE_STUN_URLS` | Optional comma-separated STUN URLs. |
| `CARE_TURN_URLS` and `CARE_TURN_SECRET` | Optional managed TURN addresses and shared REST-credential secret. The room API issues one-hour TURN credentials only to authorized participants. The shared secret stays on the server. |
| `CARE_CLINICAL_SUPERADMIN_IDS` | Explicit comma-separated numeric Super Admin account IDs allowed to inspect and download submitted clinical documents. Defaults to no grant. |
| `CARE_PHARMACY_SUPERADMIN_IDS` | Explicit comma-separated Super Admin IDs allowed to review and attest prescriptions for pharmacy orders. Defaults to no grant. |
| `CARE_PDF_LOGO` and `CARE_PDF_FONT` | Optional deployment asset paths. The monorepo logo is used when available. Configure a suitable font when issued text needs broader script coverage than the PDF base font. |

## Doctor onboarding and scope

- Super Admin may onboard a provider or store for platform operation, or assign an eligible Admin at creation. Admin accounts need an active `manageServices` grant and see records assigned to them. The existing schema has no general tenant membership that can be inferred safely. This scope deliberately follows the responsible operator, and a doctor's clinical records and a store's orders inherit that ownership.
- Onboard name, validated contact information, specialization, registration, photo, certificate and signature. Operators explicitly verify credentials before enabling the doctor. Verification is a human review and does not query a licensing registry. Changing the registration, login email or certificate clears verification and access. Resolve open consultations before deactivation or credential replacement.
- An authorized operator can issue a single-use invitation after activation. Share the link privately with the verified doctor. The one-hour code is hashed at rest and transmitted in the browser fragment until the doctor submits it. The doctor sets a password and signs in at `/doctor-login`. The repository has no email delivery service, so invitation handoff is manual.
- Doctor account tokens are stored in session storage and backed by an active-account version check on every care request. Doctors set availability and see only their assigned consultations and prescriptions. The Doctor portal uses the existing theme, navigation and tour system.

## Consultations and prescriptions

The User uses a confirmed teleconsultation booking from the existing benefits flow, selects an owned dependent or self, selects voice or video and requests an eligible doctor. For bookings with a known specialization, the request uses that specialization. No new subscription, sponsorship, fee or payment policy is applied. The old booking status is not proof that money was collected. New bookings record the selected dependent by ID when present. Older records without an ID use a name check plus current owner validation.

Assignment locks an available doctor record and the source booking. Uniqueness constraints prevent duplicate assignment for a booking and simultaneous open consultations for one doctor. A doctor can accept, decline, mark missed, start or complete an assigned consultation within allowed state transitions. A user can cancel before it starts. The User and Doctor screens poll current state while visible.

The WebRTC room uses separate, short-lived room authorization bound to the account and consultation. Only current participants can post or read signals. Signal rows use a short retention window, are cleared on terminal state transitions, and old rows are pruned when signaling occurs. Media is peer-to-peer or relayed by configured TURN. The app does not record media. Closing, leaving and reconnecting release media tracks and peer resources. Internet and mobile-carrier reliability depends on configured, tested TURN and HTTPS infrastructure.

After completion, the assigned doctor can save a draft, preview the standard A4 PDF, then explicitly submit it. Submission saves the doctor snapshot and signature image with the prescription and its medicine rows in one transaction. Prescription issuance is unique per consultation and issued records are immutable through the API. The displayed signature is an image. The document is not a certified electronic signature. Patient-facing PDF output excludes internal clinical notes. The account that owns the consultation can view its submitted prescription. Administrative clinical content requires an explicit grant in addition to operator scope. Prescription and sensitive-document access generates attribution events.

## Medicine inventory and ordering

Authorized operators onboard a store, review its licence, and activate it. Inventory is maintained per store. Operators can add, edit, filter and import medicines through the CSV template or its equivalent first XLSX worksheet. Uploads are limited to 500 rows and one MB compressed. The server bounds expanded workbook size and checks required fields, duplicate batch identity, stock, price and expiry. A validation failure leaves inventory unchanged. The review form uses a stock version to detect concurrent updates.

Only verified, active ZoroCare stores at the delivery PIN code with eligible inventory are listed. Order placement locks store and inventory rows, checks the requested quantities and accepts the server price only. The reviewed quoted price can be sent as an expectation to detect changes. A request key makes retries idempotent. Cancellation restores reserved stock once. Order and item rows preserve the original amount and item description. Pending prescription orders require an owned issued prescription and an explicit, attributable pharmacy review before they can be confirmed. A pharmacy reviewer needs a distinct `verifyPharmacyOrders` grant and receives only the prescription details necessary for that order. No medicine matching or prescribing advice is generated by the application.

Order processing is Pending → Confirmed → Processing → Ready → Out for delivery → Delivered. Operators can cancel before dispatch. Users can cancel pending orders. The Delivered state is completion. Reports aggregate real matched orders, unique customers, line items, units and original order values. Excel and PDF exports use the same filters and contain aggregates. Order value is distinct from settled revenue. No payment gateway, delivery fee or automatic dispatch was introduced.

The local catalog and order model records `source=zorocare`. Provider integration belongs at the catalog/availability and fulfilment boundary. MedPlus is disabled and requires authorization, official specifications, credentials, privacy review and contract tests before an adapter can be enabled.

## API map

All application endpoints use JSON unless listed as file responses. Authorized care responses use no-store. Operations outside the owning role or scope fail before data is returned. The aliases `management`, `doctor` and `user` apply separate account gates under `/api/care`.

| Family | Operations |
|---|---|
| `doctor/auth` | `POST /login`, `POST /activate` |
| `doctor/profile` | `GET /`, `PUT /availability` |
| `management/doctors` | `GET /`, `POST /`, `PUT /:id`, `POST /:id/status`, `POST /:id/activation`, `GET /:id/file/:kind` |
| `management` | `GET /operators` (Super Admin only), `GET /specialties`, `GET /consultation-settings`, `GET /prescription-template` |
| `management/consultations`, `doctor/consultations`, `user/consultations` | `GET /`, `GET /summary`, `GET /:id`. `GET /options` and `POST /` require User. `PUT /:id/status` and room endpoints require a consultation participant. Room access uses `POST /:id/room` and `GET/POST /:id/signals` with `X-Care-Room`. |
| `management/prescriptions`, `doctor/prescriptions`, `user/prescriptions` | `GET /`, `GET /:consultationId`, `GET /:consultationId/pdf`. `PUT /:consultationId` and `POST /:consultationId/preview` require the assigned doctor. |
| `management/stores` | `GET /`, `POST /`, `PUT /:id`, `POST /:id/status`, `GET /:id/licence` |
| `management/inventory` | `GET /?store=…`, `GET /template`, `POST /:store`, `PUT /:store/:id`, `POST /:store/upload` |
| `user/pharmacy` | `GET /?pin=…`, optionally with search and page |
| `management/orders`, `user/orders` | `GET /`, `GET /:id`, `PUT /:id/status`. User alone places orders via `POST /`. Pharmacy reviewers use `GET /:id/review` and `POST /:id/verify-prescription`. Management overview is `GET /overview`. |
| `management/reports` | `GET /` and `GET /export/:format`. Formats `xlsx` and `pdf`. |
| `/api/corporate/auth/profile` | `GET` returns only the authenticated Corporate account. The Corporate navbar no longer downloads the global directory. |

The audited legacy management mounts now require authenticated principals and existing grants. The legacy User booking, subscription and dependent endpoints require the User principal type. These adjustments preserve the established operational platform directory roles. They do not introduce a tenant-membership model into legacy records.

## Files and verification

- New server modules are in `server/src/care`. `server/src/app.ts` exports the Express application for isolated verification and `server/src/server.ts` retains the existing startup path.
- New schema and tests are in `server/migrations` and `server/test/care.integration.test.ts`.
- Shared UI is in `client/src/components/care`. The two existing shared Service Management detail components now use it. Obsolete local metrics, doctor/clinical rows, and medicine order fixtures were removed from those two detail components. The Order Medicine Settings JSX was kept. The existing customer booking modal still owns the booking selection and links to the online consultation step.
- Shared auth, role navigation and guide integration changed in the existing controller/router, platform management consumer and Guided Tour files. Other portal workflows retain their existing views.
- The PostgreSQL test intentionally requires `CARE_TEST_RUN=1`, an explicitly named fresh `zoro_care_test_*` database, a dedicated temporary Unix-socket directory matching `/tmp/zorocare-care-db.*/socket` and no `DATABASE_URL`. Set the local `DB_*` settings with `DB_USER=zoro_test` and `DB_PORT=55432`, then run `npm run test:care` from the server. The test switches into the disposable socket directory and generates its own JWT secret before loading database code. The suite initializes existing schema in that disposable database, applies care migrations twice, signs in synthetic accounts and verifies persisted workflows and downloads.
- Remaining release work includes validating external TURN/HTTPS, authorizing notification delivery and payment settlement integrations where required, and reviewing operational controls from the audit such as database TLS identity verification and distributed rate limits. Node-process rate limits apply in the current app. Upload type and size checks restrict inputs, while organizational document review and malware-scanning requirements still depend on deployment policy.

## Verification results

| Check | Result |
|---|---|
| Frontend and backend production builds | Passed. The client still emits its existing Vite large-entry-chunk warning. |
| TypeScript | Client app, client Vite config and server type checks passed with zero diagnostics. |
| ESLint | Baseline 36 errors and 3 warnings. Final 35 errors and 3 warnings, with zero diagnostics in the new care components. The remaining findings are from existing code paths. |
| PostgreSQL integration | Six grouped tests passed against a fresh PostgreSQL 18 Unix-socket fixture. They cover permissions, activation and verification, dependent booking and call authorization, competing acceptance, draft and issuance, PDF protection, CSV/XLSX inventory, stock revisions, expiry, concurrent placement, cancellation, pharmacy review, status transitions and report exports. |
| Chromium | 216 responsive renders across Admin, Super Admin, Doctor and User surfaces in Light and Dark at widths from 320 to 1920 px. No page-level horizontal overflow or uncaught page errors were observed. Real synthetic sign-in, user requests, both WebRTC call modes, reconnection, clinician review and issuance, user PDF preview and medicine checkout used the isolated API and database. Browser microphone and camera streams were synthetic. |
| PDF layout | All three pages of a 30-line synthetic prescription and both pages of a medicine order report fixture were rendered and visually inspected at A4. Repeated table headers and page numbering were present. |
| Runtime package audit | Backend public registry check reported four moderate package entries in the Excel writer chain and zero high or critical entries. This check does not establish deployed reachability or replace the earlier frontend dependency audit. |
| Scope integrity | The existing Order Medicine Settings implementation matches the original JSX. No production migration, deployment, commit or push was performed. |

## Change inventory

37 existing implementation files modified and 35 files created. No application files were deleted.

<details><summary>Modified files</summary>

- `client/src/components/admin/AdminCorporateHubCom.tsx`
- `client/src/components/admin/AdminInsuranceHubCom.tsx`
- `client/src/components/admin/AdminUserHubCom.tsx`
- `client/src/components/common/MobileAppNav.tsx`
- `client/src/components/common/guided-tour/tourConfig.ts`
- `client/src/components/common/guided-tour/tourStorage.ts`
- `client/src/components/common/guided-tour/tourTypes.ts`
- `client/src/components/common/guided-tour/tours/services.ts`
- `client/src/components/common/service-management/ServiceDetailShell.tsx`
- `client/src/components/common/service-management/ServiceManagementHub.tsx`
- `client/src/components/common/service-management/details/DoctorConsultationDetails.tsx`
- `client/src/components/common/service-management/details/OrderMedicineDetails.tsx`
- `client/src/components/corporate/CorporateNavbar.tsx`
- `client/src/components/superadmin/SuperAdminAdministrationCom.tsx`
- `client/src/components/superadmin/SuperAdminCorporateHubCom.tsx`
- `client/src/components/superadmin/SuperAdminInsuranceHubCom.tsx`
- `client/src/components/superadmin/SuperAdminUserHubCom.tsx`
- `client/src/components/user/TeleConsultationFlowModal.tsx`
- `client/src/components/user/UserHistoryCom.tsx`
- `client/src/components/user/UserServicesCom.tsx`
- `client/src/pages/auth/CommonLogin.tsx`
- `client/src/routes/AppRoutes.tsx`
- `server/package-lock.json`
- `server/package.json`
- `server/src/controllers/admin/adminAuthController.ts`
- `server/src/controllers/corporate/corporateAuthController.ts`
- `server/src/controllers/insurance/insuranceAuthController.ts`
- `server/src/controllers/superadmin/saAuthController.ts`
- `server/src/controllers/user/userAuthController.ts`
- `server/src/controllers/user/userBookingController.ts`
- `server/src/middleware/authMiddleware.ts`
- `server/src/models/user/userBookingModel.ts`
- `server/src/routes/corporate/corporateAuthRoutes.ts`
- `server/src/routes/user/userBookingRoutes.ts`
- `server/src/routes/user/userDependentRoutes.ts`
- `server/src/routes/user/userSubscriptionRoutes.ts`
- `server/src/server.ts`

</details>

<details><summary>Created files</summary>

- `client/src/components/care/CallRoom.tsx`
- `client/src/components/care/CareUi.tsx`
- `client/src/components/care/ConsultationList.tsx`
- `client/src/components/care/DoctorPortal.tsx`
- `client/src/components/care/ManagementRecords.tsx`
- `client/src/components/care/OrderList.tsx`
- `client/src/components/care/PharmacyInventory.tsx`
- `client/src/components/care/PharmacyReports.tsx`
- `client/src/components/care/PrescriptionEditor.tsx`
- `client/src/components/care/ServiceOperations.tsx`
- `client/src/components/care/UserCare.tsx`
- `client/src/components/care/careApi.ts`
- `client/src/components/care/careHooks.ts`
- `client/src/components/care/careTypes.ts`
- `client/src/components/care/display.ts`
- `client/src/components/common/accountFetch.ts`
- `client/src/components/common/guided-tour/tours/doctor.ts`
- `docs/implementation/CARE_SERVICES.md`
- `server/migrations/001_care_services.sql`
- `server/migrations/002_booking_patient.sql`
- `server/src/app.ts`
- `server/src/care/access.ts`
- `server/src/care/consultations.ts`
- `server/src/care/core.ts`
- `server/src/care/doctors.ts`
- `server/src/care/inventory.ts`
- `server/src/care/migrate.ts`
- `server/src/care/orders.ts`
- `server/src/care/pdf.ts`
- `server/src/care/prescriptions.ts`
- `server/src/care/reports.ts`
- `server/src/care/routes.ts`
- `server/src/care/specialties.ts`
- `server/src/care/stores.ts`
- `server/test/care.integration.test.ts`

</details>

## Form validation and upload standards

The review covered **20 form and filter sets and 105 input definitions**. That includes 12 write or interaction forms (71 inputs) and eight filter sets (34 inputs). The count includes one representative prescription medicine row and one cart quantity field, counts shared Admin and Super Admin screens once, and excludes calculated totals, read-only values and status action buttons.

| Portal | Reviewed and updated areas |
|---|---|
| Admin and Super Admin | Doctor and pharmacy onboarding and editing, consultation and prescription filters, inventory editor and bulk import, pharmacy review, order filters and report dates |
| Doctor | Sign-in and activation, consultation and prescription filters, draft prescription and medicine rows |
| User | Booking and consultation requests, consultation and prescription views with shared filters, pharmacy availability and search, cart quantities, checkout address and order filters |

The shared rules enforce required and optional values, field-specific text lengths, email and mobile format, safe registration references, supported selections, dates and date ordering, six-digit Indian PINs, GSTIN format, store hours and coordinates, stock and quantities as whole numbers, and price precision. Local-language names are supported. Indian mobile values are normalized for comparison, and existing international values and legacy edit scenarios remain supported. Prescription drafts may omit unfinished fields. Issuance requires complete medicine rows and clinical fields. The server remains authoritative for eligibility, access, field validation, existing record conflicts and order quantities.

The browser displays errors beside their fields, connects labels and error descriptions to controls, validates on blur and submission, and focuses the first invalid input when a submission fails. The API returns field-keyed errors, including errors in individual prescription rows. File controls provide keyboard-operable selection, drag and drop, format and size guidance, preview, replacement and removal of a staged upload. A valid existing record can still be edited without re-uploading a document.

| Upload | Extensions | Maximum size | Guidance |
|---|---|---:|---|
| Doctor photo | JPG, JPEG, PNG | 1 MiB | 512 × 512 px recommended |
| Doctor signature | PNG, JPG, JPEG | 1 MiB | 600 × 200 px recommended, with a clear or white background |
| Medical certificate | PDF, JPG, JPEG, PNG | 2 MiB | Use a readable scan. A4 is recommended |
| Pharmacy licence | PDF, JPG, JPEG, PNG | 2 MiB | Use a readable scan. A4 is recommended |
| Bulk medicine inventory | XLSX, CSV | 1 MiB | Use the provided template. Maximum 500 medicine rows |

Image uploads must contain a single decodable image, at most 2,400 pixels on either side and four megapixels in total. PDF uploads require a readable, unencrypted document with at least one page. The API checks filenames, extension and supplied MIME metadata, canonical base64, decoded size, image encoding and PDF structure. Clients submitting uploads directly must provide `name`, `mime` and base64 `data`. An absent browser MIME value may be sent as an empty string. The server determines the stored MIME type and keeps the original validated bytes. Existing document scopes and generated download names continue to apply. Doctor signatures remain private.

The importer enforces template headers, workbook and expanded ZIP limits, bounded worksheet dimensions and row limits. It rejects unsupported worksheets containing formulas, external links or embedded documents, and reports invalid rows with the row number, column, value and message where available. Duplicate records or any invalid row abort the entire batch. A structurally valid PDF can still contain unsafe content. Structural validation does not provide malware scanning. GSTIN checks establish format only.

`validationRules.ts` and `uploadRules.ts` replace repeated validation expressions and upload metadata and size constants across the client and server. `formValidation.ts` and the existing `CareUi.tsx` components provide shared inline field feedback. `UploadField.tsx` replaces separate care upload controls and uses the same file rules as the API. `uploadValidation.ts` adds server-side decoding with Sharp and PDF parsing with pdf-lib. The inventory parser extends the existing CSV/XLSX flow. The change requires no database migrations.

<details><summary>Files changed in this pass</summary>

- Added `client/src/components/care/formValidation.ts` and `UploadField.tsx`.
- Added `server/src/care/validationRules.ts`, `uploadRules.ts` and `uploadValidation.ts`.
- Updated `client/src/components/care/` files `CareUi.tsx`, `ManagementRecords.tsx`, `DoctorPortal.tsx`, `PharmacyInventory.tsx`, `PrescriptionEditor.tsx`, `ConsultationList.tsx`, `OrderList.tsx`, `PharmacyReports.tsx`, `UserCare.tsx`, `careApi.ts` and `careHooks.ts`.
- Updated `client/src/components/user/TeleConsultationFlowModal.tsx` and `client/vite.config.ts`.
- Updated `server/src/care/` files `core.ts`, `doctors.ts`, `stores.ts`, `inventory.ts`, `orders.ts`, `consultations.ts`, `prescriptions.ts` and `specialties.ts`, plus `server/src/controllers/user/userBookingController.ts`.
- Updated `server/package.json`, `server/package-lock.json`, `server/test/care.integration.test.ts` and this guide.

</details>

### Verification for this pass

| Check | Result |
|---|---|
| Production builds | Client and server passed. Vite reported its large-chunk warning |
| TypeScript | Client app, client tooling and server passed |
| ESLint | The same 35 errors and three warnings as the baseline. Zero diagnostics in the care components |
| Isolated PostgreSQL | All eight integration groups passed, including direct API validation, legacy booking payment defaults, document scope and reuse, activation, room access and lifecycle, prescription issuance and visibility, imports, stock reservation, order review and reports |
| Chrome responsive checks | 72 combinations across Admin and Super Admin doctor and store onboarding at 320, 390, 768, 1024, 1440 and 1920 px in Light, Dark and System modes. Each checked inline errors and horizontal overflow |
| Chrome validation | Invalid doctor sign-in and activation, spoofed and valid image selection, preview and removal, invalid report date range with Excel export disabled, and user PIN, quantity and address errors followed by successful checkout |
| Chrome workflow regression | Voice and video calls connected, reconnected and completed with synthetic media. A prescription was drafted, previewed, issued and opened as a PDF by the patient. Medicine checkout passed |
| Order Medicine Settings | Settings component matched the original checked-in component |

Verification used synthetic accounts and a disposable database. The responsive matrix covered the two onboarding dialogs. Browser coverage for the other forms was targeted, and calls used local Chrome with synthetic devices. External TURN and real-device behavior were outside this verification.
