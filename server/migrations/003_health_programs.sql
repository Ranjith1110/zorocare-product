-- Health Checkup Booking, Care Program and Wellness Program (additive, non-destructive).
-- Depends on 001 (care_events, admins) and the legacy platform_users, corporates,
-- insurance_brokers, user_dependents and user_service_bookings tables.

-- Audit events for the new entities.
ALTER TABLE care_events DROP CONSTRAINT care_events_entity_type_check;
ALTER TABLE care_events ADD CONSTRAINT care_events_entity_type_check
    CHECK (entity_type IN ('doctor','consultation','prescription','store','inventory','order',
        'health_provider','health_package','health_booking','health_sponsorship','care_program'));

-- Verified sponsorship membership. Nothing populated a user's corporate or broker relationship before;
-- only the free-text organization name existed. Columns are nullable and are set through management.
ALTER TABLE platform_users
    ADD COLUMN IF NOT EXISTS corporate_id integer REFERENCES corporates(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS insurance_broker_id integer REFERENCES insurance_brokers(id) ON DELETE SET NULL;
ALTER TABLE platform_users DROP CONSTRAINT IF EXISTS platform_users_one_sponsor;
ALTER TABLE platform_users ADD CONSTRAINT platform_users_one_sponsor
    CHECK (corporate_id IS NULL OR insurance_broker_id IS NULL);
CREATE INDEX IF NOT EXISTS platform_users_corporate_idx ON platform_users(corporate_id) WHERE corporate_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS platform_users_broker_idx ON platform_users(insurance_broker_id) WHERE insurance_broker_id IS NOT NULL;

-- Conservative backfill: only an unambiguous, case-insensitive name match for users already typed Corporate or Insurance.
UPDATE platform_users u SET corporate_id=c.id
FROM corporates c
WHERE u.type='Corporate' AND u.corporate_id IS NULL AND u.insurance_broker_id IS NULL
  AND lower(btrim(u.organization))=lower(btrim(c.name))
  AND (SELECT count(*) FROM corporates x WHERE lower(btrim(x.name))=lower(btrim(c.name)))=1;
UPDATE platform_users u SET insurance_broker_id=b.id
FROM insurance_brokers b
WHERE u.type='Insurance' AND u.corporate_id IS NULL AND u.insurance_broker_id IS NULL
  AND lower(btrim(u.organization))=lower(btrim(b.name))
  AND (SELECT count(*) FROM insurance_brokers x WHERE lower(btrim(x.name))=lower(btrim(b.name)))=1;

-- Hospital and diagnostic centre directory (minimum needed for package assignment and bookings).
CREATE TABLE care_providers (
    id serial PRIMARY KEY,
    name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
    provider_type text NOT NULL CHECK (provider_type IN ('Hospital','Diagnostic Centre')),
    city text NOT NULL CHECK (char_length(city) BETWEEN 2 AND 80),
    state text NOT NULL,
    pin text NOT NULL CHECK (pin ~ '^[1-9][0-9]{5}$'),
    address text NOT NULL DEFAULT '' CHECK (char_length(address) <= 300),
    supports_home_collection boolean NOT NULL DEFAULT false,
    active boolean NOT NULL DEFAULT true,
    operator_id integer REFERENCES admins(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX care_providers_name_key ON care_providers (lower(name), lower(city), pin);
CREATE INDEX care_providers_operator_idx ON care_providers (operator_id, active);

CREATE TABLE care_health_packages (
    id serial PRIMARY KEY,
    kind text NOT NULL CHECK (kind IN ('customized','sponsored')),
    name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 120),
    actual_paise integer CHECK (actual_paise >= 0),
    offer_paise integer CHECK (offer_paise >= 0),
    booking_type text CHECK (booking_type IN ('clinic_visit','home_collection')),
    corporate_id integer REFERENCES corporates(id),
    broker_id integer REFERENCES insurance_brokers(id),
    image_name text,
    image_mime text,
    image_file bytea,
    active boolean NOT NULL DEFAULT true,
    operator_id integer REFERENCES admins(id) ON DELETE SET NULL,
    version integer NOT NULL DEFAULT 1,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT care_health_packages_shape CHECK (
        (kind='customized' AND actual_paise IS NOT NULL AND offer_paise IS NOT NULL AND offer_paise <= actual_paise
            AND corporate_id IS NULL AND broker_id IS NULL)
        OR
        (kind='sponsored' AND actual_paise IS NULL AND offer_paise IS NULL AND booking_type IS NOT NULL
            AND ((corporate_id IS NOT NULL)::integer + (broker_id IS NOT NULL)::integer) = 1)),
    CONSTRAINT care_health_packages_image_pair CHECK ((image_file IS NULL) = (image_mime IS NULL))
);
CREATE UNIQUE INDEX care_health_packages_name_key ON care_health_packages (kind, lower(name));
CREATE INDEX care_health_packages_list_idx ON care_health_packages (kind, active, id DESC);
CREATE INDEX care_health_packages_corporate_idx ON care_health_packages (corporate_id) WHERE corporate_id IS NOT NULL;
CREATE INDEX care_health_packages_broker_idx ON care_health_packages (broker_id) WHERE broker_id IS NOT NULL;

CREATE TABLE care_health_package_parameters (
    package_id integer NOT NULL REFERENCES care_health_packages(id),
    position integer NOT NULL CHECK (position >= 1),
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
    PRIMARY KEY (package_id, position)
);
CREATE UNIQUE INDEX care_health_package_parameters_name_key ON care_health_package_parameters (package_id, lower(name));

CREATE TABLE care_health_package_providers (
    package_id integer NOT NULL REFERENCES care_health_packages(id),
    provider_id integer NOT NULL REFERENCES care_providers(id),
    PRIMARY KEY (package_id, provider_id)
);
CREATE INDEX care_health_package_providers_provider_idx ON care_health_package_providers (provider_id);

-- Booking detail. The legacy user_service_bookings row remains the user's history entry;
-- this row holds the authoritative lifecycle and a snapshot of the package at booking time.
CREATE TABLE care_health_bookings (
    id serial PRIMARY KEY,
    booking_id integer NOT NULL UNIQUE REFERENCES user_service_bookings(id),
    user_id integer NOT NULL REFERENCES platform_users(id),
    dependent_id integer REFERENCES user_dependents(id) ON DELETE SET NULL,
    patient_name text NOT NULL,
    package_id integer NOT NULL REFERENCES care_health_packages(id),
    package_name text NOT NULL,
    package_kind text NOT NULL CHECK (package_kind IN ('customized','sponsored')),
    parameters jsonb NOT NULL,
    actual_paise integer CHECK (actual_paise >= 0),
    offer_paise integer CHECK (offer_paise >= 0),
    charged_paise integer NOT NULL CHECK (charged_paise >= 0),
    provider_id integer NOT NULL REFERENCES care_providers(id),
    provider_name text NOT NULL,
    provider_city text NOT NULL,
    booking_type text NOT NULL CHECK (booking_type IN ('clinic_visit','home_collection')),
    corporate_id integer REFERENCES corporates(id),
    broker_id integer REFERENCES insurance_brokers(id),
    sponsor_name text,
    appointment_date date NOT NULL,
    appointment_slot text NOT NULL,
    address text,
    pin text,
    fasting_confirmed boolean NOT NULL DEFAULT false,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','completed','cancelled')),
    request_key text NOT NULL CHECK (char_length(request_key) BETWEEN 8 AND 80),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    confirmed_at timestamptz,
    completed_at timestamptz,
    cancelled_at timestamptz,
    CONSTRAINT care_health_bookings_home_address CHECK (booking_type <> 'home_collection' OR (address IS NOT NULL AND pin IS NOT NULL))
);
CREATE UNIQUE INDEX care_health_bookings_request_key ON care_health_bookings (user_id, request_key);
CREATE UNIQUE INDEX care_health_bookings_duplicate ON care_health_bookings (user_id, coalesce(dependent_id,0), package_id, appointment_date)
    WHERE status <> 'cancelled';
CREATE INDEX care_health_bookings_user_idx ON care_health_bookings (user_id, id DESC);
CREATE INDEX care_health_bookings_report_idx ON care_health_bookings (created_at DESC, status);
CREATE INDEX care_health_bookings_package_idx ON care_health_bookings (package_id);
CREATE INDEX care_health_bookings_provider_idx ON care_health_bookings (provider_id);

-- Care Program and Wellness Program catalogues.
CREATE TABLE care_programs (
    id serial PRIMARY KEY,
    service text NOT NULL CHECK (service IN ('care','wellness')),
    name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
    services text NOT NULL CHECK (char_length(services) BETWEEN 2 AND 600),
    price_paise integer NOT NULL CHECK (price_paise >= 0),
    billing_cycle text NOT NULL CHECK (billing_cycle IN ('Monthly','Quarterly','Annually')),
    image_name text,
    image_mime text,
    image_file bytea,
    active boolean NOT NULL DEFAULT true,
    operator_id integer REFERENCES admins(id) ON DELETE SET NULL,
    version integer NOT NULL DEFAULT 1,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT care_programs_image_pair CHECK ((image_file IS NULL) = (image_mime IS NULL))
);
CREATE UNIQUE INDEX care_programs_name_key ON care_programs (service, lower(name));
CREATE INDEX care_programs_list_idx ON care_programs (service, active, id DESC);

-- History of user participation. Snapshots keep records readable after a program changes or is deactivated.
-- No user-facing enrollment flow exists yet, so rows are written only by a future enrollment feature.
CREATE TABLE care_program_enrollments (
    id serial PRIMARY KEY,
    program_id integer NOT NULL REFERENCES care_programs(id),
    user_id integer NOT NULL REFERENCES platform_users(id),
    service text NOT NULL CHECK (service IN ('care','wellness')),
    program_name text NOT NULL,
    organization text,
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','cancelled')),
    enrolled_at timestamptz NOT NULL DEFAULT now(),
    starts_on date,
    completed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX care_program_enrollments_report_idx ON care_program_enrollments (service, enrolled_at DESC);
CREATE INDEX care_program_enrollments_program_idx ON care_program_enrollments (program_id);
CREATE INDEX care_program_enrollments_user_idx ON care_program_enrollments (user_id);

-- Persisted service settings (one row per setting).
CREATE TABLE care_service_settings (
    service text NOT NULL CHECK (service IN ('health_checkup','care_program','wellness_program')),
    key text NOT NULL CHECK (char_length(key) BETWEEN 1 AND 60),
    enabled boolean NOT NULL,
    updated_by_kind text,
    updated_by_id integer,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (service, key)
);
