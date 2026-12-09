CREATE TABLE care_doctors (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    operator_id integer REFERENCES admins(id) ON DELETE SET NULL,
    name text NOT NULL,
    mobile text NOT NULL UNIQUE,
    email text NOT NULL UNIQUE CHECK (email = lower(email)),
    specialty text NOT NULL,
    registration text NOT NULL UNIQUE,
    verified_at timestamptz,
    active boolean NOT NULL DEFAULT false,
    available boolean NOT NULL DEFAULT false,
    password_hash text,
    session_version integer NOT NULL DEFAULT 0,
    activation_digest bytea,
    activation_expires timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (NOT active OR verified_at IS NOT NULL),
    CHECK (NOT available OR (active AND password_hash IS NOT NULL))
);
CREATE INDEX care_doctors_assignment ON care_doctors(specialty,id) WHERE active AND available;
CREATE INDEX care_doctors_operator ON care_doctors(operator_id);
CREATE UNIQUE INDEX care_doctors_activation ON care_doctors(activation_digest) WHERE activation_digest IS NOT NULL;

CREATE TABLE care_doctor_files (
    doctor_id integer NOT NULL REFERENCES care_doctors(id),
    kind text NOT NULL CHECK (kind IN ('photo','certificate','signature')),
    mime text NOT NULL CHECK (mime IN ('image/png','image/jpeg','application/pdf')),
    content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 2097152),
    PRIMARY KEY (doctor_id,kind)
);

CREATE TABLE care_consultations (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reference uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    user_id integer NOT NULL REFERENCES platform_users(id),
    dependent_id integer REFERENCES user_dependents(id) ON DELETE SET NULL,
    booking_id integer NOT NULL UNIQUE REFERENCES user_service_bookings(id),
    doctor_id integer NOT NULL REFERENCES care_doctors(id),
    patient_name text NOT NULL,
    patient_age integer,
    patient_gender text,
    specialty text NOT NULL,
    mode text NOT NULL CHECK (mode IN ('voice','video')),
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','in_progress','completed','declined','cancelled','missed')),
    requested_at timestamptz NOT NULL DEFAULT now(),
    accepted_at timestamptz,
    started_at timestamptz,
    completed_at timestamptz
);
CREATE INDEX care_consultations_user ON care_consultations(user_id, id DESC);
CREATE INDEX care_consultations_doctor ON care_consultations(doctor_id, id DESC);
CREATE UNIQUE INDEX care_consultations_doctor_busy ON care_consultations(doctor_id)
    WHERE status IN ('pending','accepted','in_progress');

CREATE TABLE care_events (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    entity_type text NOT NULL CHECK (entity_type IN ('doctor','consultation','prescription','store','inventory','order')),
    entity_id integer NOT NULL,
    action text NOT NULL,
    actor_kind text NOT NULL CHECK (actor_kind IN ('superadmin','admin','doctor','user')),
    actor_id integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX care_events_entity ON care_events(entity_type,entity_id,id);

CREATE TABLE care_call_signals (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    consultation_id integer NOT NULL REFERENCES care_consultations(id),
    sender text NOT NULL CHECK (sender IN ('user','doctor')),
    message jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX care_call_signals_room ON care_call_signals(consultation_id,id);
CREATE INDEX care_call_signals_expiry ON care_call_signals(created_at);

CREATE TABLE care_prescriptions (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reference uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    consultation_id integer NOT NULL UNIQUE REFERENCES care_consultations(id),
    assessment text NOT NULL DEFAULT '',
    notes text NOT NULL DEFAULT '',
    advice text NOT NULL DEFAULT '',
    follow_up text NOT NULL DEFAULT '',
    doctor_snapshot jsonb,
    signature_mime text,
    signature bytea,
    submitted_at timestamptz,
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (submitted_at IS NULL OR (doctor_snapshot IS NOT NULL AND signature IS NOT NULL AND length(assessment)>0))
);

CREATE TABLE care_prescription_items (
    prescription_id integer NOT NULL REFERENCES care_prescriptions(id),
    position integer NOT NULL CHECK (position BETWEEN 1 AND 30),
    name text NOT NULL,
    strength text NOT NULL,
    dosage text NOT NULL,
    frequency text NOT NULL,
    duration text NOT NULL,
    route text NOT NULL,
    instructions text NOT NULL,
    PRIMARY KEY (prescription_id,position)
);

CREATE TABLE care_stores (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    operator_id integer REFERENCES admins(id) ON DELETE SET NULL,
    name text NOT NULL,
    contact text NOT NULL,
    mobile text NOT NULL,
    email text NOT NULL,
    licence text NOT NULL UNIQUE,
    licence_mime text NOT NULL CHECK (licence_mime IN ('image/png','image/jpeg','application/pdf')),
    licence_file bytea NOT NULL CHECK (octet_length(licence_file) BETWEEN 1 AND 2097152),
    gst text NOT NULL DEFAULT '',
    address text NOT NULL,
    locality text NOT NULL,
    city text NOT NULL,
    district text NOT NULL,
    state text NOT NULL,
    pin text NOT NULL CHECK (pin ~ '^[1-9][0-9]{5}$'),
    latitude numeric(9,6) CHECK (latitude BETWEEN -90 AND 90),
    longitude numeric(9,6) CHECK (longitude BETWEEN -180 AND 180),
    hours text NOT NULL,
    verified_at timestamptz,
    active boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (NOT active OR verified_at IS NOT NULL)
);
CREATE INDEX care_stores_pin ON care_stores(pin) WHERE active;
CREATE INDEX care_stores_operator ON care_stores(operator_id);

CREATE TABLE care_inventory (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    store_id integer NOT NULL REFERENCES care_stores(id),
    name text NOT NULL,
    generic text NOT NULL DEFAULT '',
    brand text NOT NULL DEFAULT '',
    category text NOT NULL,
    manufacturer text NOT NULL,
    strength text NOT NULL,
    form text NOT NULL,
    pack text NOT NULL,
    batch text NOT NULL DEFAULT '',
    expiry date,
    mrp integer NOT NULL CHECK (mrp > 0),
    price integer NOT NULL CHECK (price > 0 AND price <= mrp),
    stock integer NOT NULL CHECK (stock >= 0),
    version integer NOT NULL DEFAULT 0,
    requires_rx boolean NOT NULL,
    active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX care_inventory_batch ON care_inventory(store_id,lower(name),lower(strength),lower(form),lower(pack),lower(batch));
CREATE INDEX care_inventory_available ON care_inventory(store_id,id) WHERE active AND stock>0;

CREATE TABLE care_orders (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reference uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    request_key uuid NOT NULL,
    user_id integer NOT NULL REFERENCES platform_users(id),
    store_id integer NOT NULL REFERENCES care_stores(id),
    source text NOT NULL DEFAULT 'zorocare' CHECK (source = 'zorocare'),
    address text NOT NULL,
    pin text NOT NULL CHECK (pin ~ '^[1-9][0-9]{5}$'),
    requires_rx boolean NOT NULL,
    prescription_id integer REFERENCES care_prescriptions(id),
    rx_verified_at timestamptz,
    total bigint NOT NULL CHECK (total>0),
    status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','confirmed','processing','ready','out_for_delivery','delivered','cancelled')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE(user_id,request_key),
    CHECK (NOT requires_rx OR prescription_id IS NOT NULL)
);
CREATE INDEX care_orders_store_date ON care_orders(store_id,created_at DESC);
CREATE INDEX care_orders_user ON care_orders(user_id,id DESC);
CREATE INDEX care_orders_date ON care_orders(created_at);

CREATE TABLE care_order_items (
    order_id integer NOT NULL REFERENCES care_orders(id),
    inventory_id integer NOT NULL REFERENCES care_inventory(id),
    medicine_name text NOT NULL,
    strength text NOT NULL,
    category text NOT NULL,
    batch text NOT NULL,
    unit_price integer NOT NULL CHECK (unit_price > 0),
    quantity integer NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (order_id,inventory_id)
);
