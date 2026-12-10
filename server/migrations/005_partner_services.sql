-- Ambulance, NRI, Dental Care, Eye Care and Optical services (additive, non-destructive).
-- Depends on 001 (care_events), the legacy admins / platform_users / user_dependents tables.

ALTER TABLE care_events DROP CONSTRAINT care_events_entity_type_check;
ALTER TABLE care_events ADD CONSTRAINT care_events_entity_type_check
    CHECK (entity_type IN ('doctor','consultation','prescription','store','inventory','order',
        'health_provider','health_package','health_booking','health_sponsorship','care_program',
        'partner','service_request','nri_package','nri_request','lens','optical_order'));

-- One partner model for Ambulance, Dental, Eye Care and Optical onboarding.
CREATE TABLE care_partners (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    service text NOT NULL CHECK (service IN ('ambulance','dental','eye','optical')),
    operator_id integer REFERENCES admins(id) ON DELETE SET NULL,
    name text NOT NULL,
    contact_person text NOT NULL,
    mobile text NOT NULL,
    alt_mobile text NOT NULL DEFAULT '',
    email text NOT NULL,
    registration text NOT NULL,
    document_mime text CHECK (document_mime IN ('image/png','image/jpeg','application/pdf')),
    document_file bytea CHECK (document_file IS NULL OR octet_length(document_file) BETWEEN 1 AND 2097152),
    image_mime text CHECK (image_mime IN ('image/png','image/jpeg','image/webp')),
    image_file bytea CHECK (image_file IS NULL OR octet_length(image_file) BETWEEN 1 AND 2097152),
    address text NOT NULL,
    locality text NOT NULL,
    city text NOT NULL,
    district text NOT NULL,
    state text NOT NULL,
    pin text NOT NULL CHECK (pin ~ '^[1-9][0-9]{5}$'),
    latitude numeric(9,6) CHECK (latitude BETWEEN -90 AND 90),
    longitude numeric(9,6) CHECK (longitude BETWEEN -180 AND 180),
    hours text NOT NULL DEFAULT '',
    ambulance_types text[] NOT NULL DEFAULT '{}',
    availability text NOT NULL DEFAULT 'available' CHECK (availability IN ('available','busy','offline')),
    coverage text[] NOT NULL DEFAULT '{}',
    services text[] NOT NULL DEFAULT '{}',
    verified_at timestamptz,
    active boolean NOT NULL DEFAULT false,
    archived_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (NOT active OR verified_at IS NOT NULL),
    CHECK ((latitude IS NULL) = (longitude IS NULL))
);
CREATE UNIQUE INDEX care_partners_registration_key ON care_partners (service, lower(registration)) WHERE archived_at IS NULL;
CREATE INDEX care_partners_service_idx ON care_partners (service, id DESC) WHERE archived_at IS NULL;
CREATE INDEX care_partners_operator_idx ON care_partners (operator_id);

-- Ambulance, Dental and Eye Care requests share one lifecycle table. Partner name and city are
-- copied at assignment so later edits or archival of the partner do not rewrite history.
CREATE TABLE care_service_requests (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reference text NOT NULL UNIQUE,
    service text NOT NULL CHECK (service IN ('ambulance','dental','eye')),
    user_id integer NOT NULL REFERENCES platform_users(id),
    dependent_id integer REFERENCES user_dependents(id) ON DELETE SET NULL,
    patient_name text NOT NULL,
    contact text NOT NULL,
    partner_id integer REFERENCES care_partners(id),
    partner_name text,
    partner_city text,
    service_name text NOT NULL,
    pickup_address text,
    pickup_city text,
    pickup_pin text CHECK (pickup_pin IS NULL OR pickup_pin ~ '^[1-9][0-9]{5}$'),
    pickup_latitude numeric(9,6) CHECK (pickup_latitude BETWEEN -90 AND 90),
    pickup_longitude numeric(9,6) CHECK (pickup_longitude BETWEEN -180 AND 180),
    destination text,
    preferred_date date,
    preferred_time text,
    notes text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','assigned','confirmed','in_progress','completed','cancelled','rejected')),
    status_reason text NOT NULL DEFAULT '',
    request_key text NOT NULL CHECK (char_length(request_key) BETWEEN 8 AND 80),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    assigned_at timestamptz,
    confirmed_at timestamptz,
    started_at timestamptz,
    completed_at timestamptz,
    closed_at timestamptz,
    CHECK (service <> 'ambulance' OR (pickup_address IS NOT NULL AND pickup_pin IS NOT NULL)),
    CHECK (service = 'ambulance' OR (partner_id IS NOT NULL AND preferred_date IS NOT NULL))
);
CREATE UNIQUE INDEX care_service_requests_key ON care_service_requests (user_id, request_key);
CREATE INDEX care_service_requests_list ON care_service_requests (service, id DESC);
CREATE INDEX care_service_requests_partner ON care_service_requests (partner_id);
CREATE INDEX care_service_requests_user ON care_service_requests (user_id, id DESC);

CREATE TABLE care_service_request_log (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_id integer NOT NULL REFERENCES care_service_requests(id),
    from_status text,
    to_status text NOT NULL,
    note text NOT NULL DEFAULT '',
    actor_kind text NOT NULL CHECK (actor_kind IN ('superadmin','admin','user')),
    actor_id integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX care_service_request_log_idx ON care_service_request_log (request_id, id);

-- NRI packages carry two administrator-maintained prices. No exchange rate is stored or assumed.
CREATE TABLE care_nri_packages (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    operator_id integer REFERENCES admins(id) ON DELETE SET NULL,
    name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 120),
    description text NOT NULL DEFAULT '',
    category text NOT NULL CHECK (category IN ('Basic','Premium','Elite')),
    smart_ring boolean NOT NULL DEFAULT false,
    country text NOT NULL,
    currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    country_price_minor bigint NOT NULL CHECK (country_price_minor > 0),
    inr_paise bigint NOT NULL CHECK (inr_paise > 0),
    services text[] NOT NULL CHECK (cardinality(services) > 0),
    duration text NOT NULL CHECK (duration IN ('Monthly','Quarterly','Annually')),
    image_mime text CHECK (image_mime IN ('image/png','image/jpeg','image/webp')),
    image_file bytea CHECK (image_file IS NULL OR octet_length(image_file) BETWEEN 1 AND 2097152),
    active boolean NOT NULL DEFAULT true,
    archived_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX care_nri_packages_name_key ON care_nri_packages (lower(name), country) WHERE archived_at IS NULL;

CREATE TABLE care_nri_requests (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reference text NOT NULL UNIQUE,
    user_id integer NOT NULL REFERENCES platform_users(id),
    request_key text NOT NULL CHECK (char_length(request_key) BETWEEN 8 AND 80),
    customer_name text NOT NULL,
    country text NOT NULL,
    mobile text NOT NULL,
    email text NOT NULL,
    contact_method text NOT NULL CHECK (contact_method IN ('call','whatsapp','email')),
    requested_service text NOT NULL,
    package_id integer REFERENCES care_nri_packages(id),
    package_name text,
    package_currency text,
    package_country_price_minor bigint,
    package_inr_paise bigint,
    beneficiary_name text NOT NULL,
    beneficiary_relation text NOT NULL,
    beneficiary_age integer CHECK (beneficiary_age BETWEEN 0 AND 120),
    service_city text NOT NULL,
    service_pin text NOT NULL CHECK (service_pin ~ '^[1-9][0-9]{5}$'),
    message text NOT NULL DEFAULT '',
    lead_status text NOT NULL DEFAULT 'new' CHECK (lead_status IN ('new','contacted','in_progress','converted','closed')),
    service_status text NOT NULL DEFAULT 'not_started' CHECK (service_status IN ('not_started','scheduled','in_progress','completed','cancelled')),
    service_date date,
    assigned_admin_id integer REFERENCES admins(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    closed_at timestamptz
);
CREATE UNIQUE INDEX care_nri_requests_key ON care_nri_requests (user_id, request_key);
CREATE INDEX care_nri_requests_list ON care_nri_requests (id DESC);
CREATE INDEX care_nri_requests_package ON care_nri_requests (package_id);

CREATE TABLE care_nri_activity (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_id integer NOT NULL REFERENCES care_nri_requests(id),
    kind text NOT NULL CHECK (kind IN ('created','note','lead_status','service_status','assignment','details')),
    note text NOT NULL DEFAULT '',
    from_value text,
    to_value text,
    actor_kind text NOT NULL CHECK (actor_kind IN ('superadmin','admin','user')),
    actor_id integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX care_nri_activity_idx ON care_nri_activity (request_id, id);

-- Optical lens catalogue (per partner) and orders. Order rows keep lens and price snapshots.
CREATE TABLE care_lenses (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    partner_id integer NOT NULL REFERENCES care_partners(id),
    name text NOT NULL,
    lens_type text NOT NULL CHECK (lens_type IN ('Single Vision','Bifocal','Progressive','Reading','Photochromic','Contact Lens')),
    brand text NOT NULL,
    manufacturer text NOT NULL DEFAULT '',
    material text NOT NULL DEFAULT '',
    coating text NOT NULL DEFAULT '',
    specification text NOT NULL DEFAULT '',
    actual_paise integer NOT NULL CHECK (actual_paise > 0),
    offer_paise integer NOT NULL CHECK (offer_paise > 0 AND offer_paise <= actual_paise),
    quantity integer NOT NULL CHECK (quantity >= 0),
    description text NOT NULL DEFAULT '',
    requires_prescription boolean NOT NULL DEFAULT true,
    image_mime text CHECK (image_mime IN ('image/png','image/jpeg','image/webp')),
    image_file bytea CHECK (image_file IS NULL OR octet_length(image_file) BETWEEN 1 AND 2097152),
    active boolean NOT NULL DEFAULT true,
    archived_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX care_lenses_name_key ON care_lenses (partner_id, lower(name), lower(brand)) WHERE archived_at IS NULL;
CREATE INDEX care_lenses_partner ON care_lenses (partner_id, id DESC) WHERE archived_at IS NULL;

CREATE TABLE care_optical_orders (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reference text NOT NULL UNIQUE,
    request_key text NOT NULL CHECK (char_length(request_key) BETWEEN 8 AND 80),
    user_id integer NOT NULL REFERENCES platform_users(id),
    dependent_id integer REFERENCES user_dependents(id) ON DELETE SET NULL,
    patient_name text NOT NULL,
    contact text NOT NULL,
    partner_id integer NOT NULL REFERENCES care_partners(id),
    partner_name text NOT NULL,
    partner_city text NOT NULL,
    lens_id integer NOT NULL REFERENCES care_lenses(id),
    lens_name text NOT NULL,
    lens_type text NOT NULL,
    lens_brand text NOT NULL,
    lens_specification text NOT NULL DEFAULT '',
    quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 20),
    unit_paise integer NOT NULL CHECK (unit_paise > 0),
    total_paise bigint NOT NULL CHECK (total_paise > 0),
    requires_prescription boolean NOT NULL,
    prescription jsonb,
    prescription_mime text CHECK (prescription_mime IN ('image/png','image/jpeg','application/pdf')),
    prescription_file bytea CHECK (prescription_file IS NULL OR octet_length(prescription_file) BETWEEN 1 AND 2097152),
    rx_verified_at timestamptz,
    fulfilment text NOT NULL CHECK (fulfilment IN ('collection','delivery')),
    address text,
    pin text CHECK (pin IS NULL OR pin ~ '^[1-9][0-9]{5}$'),
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','processing','ready','completed','cancelled')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    confirmed_at timestamptz,
    processing_at timestamptz,
    ready_at timestamptz,
    completed_at timestamptz,
    cancelled_at timestamptz,
    CHECK (fulfilment <> 'delivery' OR (address IS NOT NULL AND pin IS NOT NULL)),
    CHECK (NOT requires_prescription OR prescription IS NOT NULL OR prescription_file IS NOT NULL)
);
CREATE UNIQUE INDEX care_optical_orders_key ON care_optical_orders (user_id, request_key);
CREATE INDEX care_optical_orders_user ON care_optical_orders (user_id, id DESC);
CREATE INDEX care_optical_orders_partner ON care_optical_orders (partner_id, id DESC);
CREATE INDEX care_optical_orders_lens ON care_optical_orders (lens_id);
