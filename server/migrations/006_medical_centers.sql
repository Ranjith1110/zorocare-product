-- Medical Centers (clinic management). Additive and non-destructive.
-- A "clinic" is a care_providers row (the same hospital / diagnostic provider already used by Health Checkup packages and bookings).
-- Depends on 001 (care_events, admins), 003 (providers, packages, bookings) and 004 (archived_at).

ALTER TABLE care_events DROP CONSTRAINT care_events_entity_type_check;
ALTER TABLE care_events ADD CONSTRAINT care_events_entity_type_check
    CHECK (entity_type IN ('doctor','consultation','prescription','store','inventory','order',
        'health_provider','health_package','health_booking','health_sponsorship','care_program',
        'partner','service_request','nri_package','nri_request','lens','optical_order',
        'medical_center','clinic_employee','clinic_checkup','clinic_report','clinic_import'));

-- Provider types: keep Hospital and Diagnostic Centre, add the other supported medical center types.
ALTER TABLE care_providers DROP CONSTRAINT care_providers_provider_type_check;
ALTER TABLE care_providers ADD CONSTRAINT care_providers_provider_type_check
    CHECK (provider_type IN ('Hospital','Diagnostic Centre','Clinic','Health Checkup Centre','Home Sample Collection Provider'));

-- Clinic profile. Columns are nullable or defaulted so providers created before this migration stay valid.
ALTER TABLE care_providers
    ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS registration text,
    ADD COLUMN IF NOT EXISTS contact_person text,
    ADD COLUMN IF NOT EXISTS designation text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS mobile text,
    ADD COLUMN IF NOT EXISTS alt_mobile text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS email text,
    ADD COLUMN IF NOT EXISTS website text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS locality text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS district text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'India',
    ADD COLUMN IF NOT EXISTS latitude numeric(9,6),
    ADD COLUMN IF NOT EXISTS longitude numeric(9,6),
    ADD COLUMN IF NOT EXISTS operating_days text[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS opening_time text,
    ADD COLUMN IF NOT EXISTS closing_time text,
    ADD COLUMN IF NOT EXISTS clinic_visit boolean NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS accepting_bookings boolean NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS verified_at timestamptz,
    ADD COLUMN IF NOT EXISTS document_mime text,
    ADD COLUMN IF NOT EXISTS document_file bytea,
    ADD COLUMN IF NOT EXISTS image_mime text,
    ADD COLUMN IF NOT EXISTS image_file bytea;
ALTER TABLE care_providers
    ADD CONSTRAINT care_providers_coordinates_check CHECK ((latitude IS NULL) = (longitude IS NULL) AND (latitude IS NULL OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))),
    ADD CONSTRAINT care_providers_files_check CHECK (
        (document_file IS NULL OR octet_length(document_file) BETWEEN 1 AND 2097152) AND
        (image_file IS NULL OR octet_length(image_file) BETWEEN 1 AND 2097152) AND
        (document_mime IS NULL OR document_mime IN ('image/png','image/jpeg','application/pdf')) AND
        (image_mime IS NULL OR image_mime IN ('image/png','image/jpeg','image/webp')));
CREATE UNIQUE INDEX care_providers_registration_key ON care_providers (lower(registration)) WHERE registration IS NOT NULL AND archived_at IS NULL;

-- A package can be switched off at one clinic without touching the package itself or other clinics.
ALTER TABLE care_health_package_providers ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true;

CREATE TABLE care_clinic_employees (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider_id integer NOT NULL REFERENCES care_providers(id),
    employee_code text NOT NULL CHECK (char_length(employee_code) BETWEEN 1 AND 40),
    name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
    designation text NOT NULL CHECK (char_length(designation) BETWEEN 2 AND 80),
    department text NOT NULL DEFAULT '' CHECK (char_length(department) <= 80),
    mobile text NOT NULL,
    email text NOT NULL DEFAULT '',
    joining_date date,
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
    registration text NOT NULL DEFAULT '',
    package_ids integer[] NOT NULL DEFAULT '{}',
    image_mime text CHECK (image_mime IN ('image/png','image/jpeg','image/webp')),
    image_file bytea CHECK (image_file IS NULL OR octet_length(image_file) BETWEEN 1 AND 2097152),
    document_mime text CHECK (document_mime IN ('image/png','image/jpeg','application/pdf')),
    document_file bytea CHECK (document_file IS NULL OR octet_length(document_file) BETWEEN 1 AND 2097152),
    archived_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX care_clinic_employees_code_key ON care_clinic_employees (provider_id, lower(employee_code)) WHERE archived_at IS NULL;
CREATE INDEX care_clinic_employees_provider_idx ON care_clinic_employees (provider_id, id DESC) WHERE archived_at IS NULL;

-- Operational checkup record, one per health booking. The booking stays the single source of truth for the booking lifecycle.
CREATE TABLE care_clinic_checkups (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reference text GENERATED ALWAYS AS ('CK-' || lpad(id::text,6,'0')) STORED,
    booking_id integer NOT NULL UNIQUE REFERENCES care_health_bookings(id),
    provider_id integer NOT NULL REFERENCES care_providers(id),
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','scheduled','sample_collected','in_progress','completed','cancelled')),
    employee_id integer REFERENCES care_clinic_employees(id),
    scheduled_at timestamptz,
    sample_collected_at timestamptz,
    started_at timestamptz,
    completed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX care_clinic_checkups_provider_idx ON care_clinic_checkups (provider_id, status, id DESC);

-- Existing health bookings get a matching checkup record (derived from the booking status, no invented activity).
INSERT INTO care_clinic_checkups (booking_id, provider_id, status, scheduled_at, completed_at)
SELECT b.id, b.provider_id,
    CASE b.status WHEN 'pending' THEN 'pending' WHEN 'confirmed' THEN 'scheduled' WHEN 'completed' THEN 'completed' ELSE 'cancelled' END,
    CASE WHEN b.status IN ('confirmed','completed') THEN COALESCE(b.confirmed_at, b.created_at) END,
    b.completed_at
FROM care_health_bookings b ON CONFLICT (booking_id) DO NOTHING;

-- Medical reports. Stored in the database, never exposed through a public URL.
CREATE TABLE care_clinic_reports (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reference text GENERATED ALWAYS AS ('RP-' || lpad(id::text,6,'0')) STORED,
    checkup_id integer NOT NULL REFERENCES care_clinic_checkups(id),
    provider_id integer NOT NULL REFERENCES care_providers(id),
    booking_id integer NOT NULL REFERENCES care_health_bookings(id),
    user_id integer NOT NULL REFERENCES platform_users(id),
    version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
    status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','released','superseded')),
    file_name text NOT NULL,
    file_mime text NOT NULL CHECK (file_mime IN ('application/pdf','image/png','image/jpeg')),
    file_content bytea NOT NULL CHECK (octet_length(file_content) BETWEEN 1 AND 2097152),
    notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 300),
    uploaded_by_kind text NOT NULL,
    uploaded_by_id integer NOT NULL,
    uploaded_at timestamptz NOT NULL DEFAULT now(),
    released_at timestamptz,
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (checkup_id, version)
);
CREATE UNIQUE INDEX care_clinic_reports_one_draft ON care_clinic_reports (checkup_id) WHERE status = 'draft';
CREATE UNIQUE INDEX care_clinic_reports_one_released ON care_clinic_reports (checkup_id) WHERE status = 'released';
CREATE INDEX care_clinic_reports_provider_idx ON care_clinic_reports (provider_id, id DESC);
CREATE INDEX care_clinic_reports_user_idx ON care_clinic_reports (user_id, id DESC) WHERE status = 'released';

-- Bulk clinic imports: idempotency key per administrator plus the row-level failure report.
CREATE TABLE care_clinic_imports (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_key text NOT NULL,
    actor_kind text NOT NULL,
    actor_id integer NOT NULL,
    file_name text NOT NULL,
    total integer NOT NULL,
    imported integer NOT NULL,
    skipped integer NOT NULL,
    failed integer NOT NULL,
    errors jsonb NOT NULL DEFAULT '[]',
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (actor_kind, actor_id, request_key)
);
