BEGIN;

CREATE TABLE IF NOT EXISTS member_dependents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id INTEGER NOT NULL REFERENCES platform_users(id) ON DELETE RESTRICT,
    full_name VARCHAR(120) NOT NULL CHECK (length(btrim(full_name)) >= 2),
    relationship TEXT NOT NULL CHECK (relationship IN ('child', 'spouse', 'parent', 'other')),
    birth_date DATE NOT NULL,
    gender TEXT NOT NULL CHECK (gender IN ('female', 'male', 'nonbinary', 'self_described', 'prefer_not_to_say')),
    contact VARCHAR(160),
    guardian_attested_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (member_id, id),
    CHECK (guardian_attested_at IS NULL OR relationship = 'child')
);

CREATE TABLE IF NOT EXISTS member_service_requests (
    reference UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id INTEGER NOT NULL REFERENCES platform_users(id) ON DELETE RESTRICT,
    dependent_id UUID,
    service TEXT NOT NULL CHECK (service = 'lab-tests'),
    mode TEXT NOT NULL CHECK (mode = 'home-collection'),
    collection_address VARCHAR(400) NOT NULL CHECK (length(btrim(collection_address)) >= 8),
    preferred_date DATE NOT NULL,
    preferred_window TEXT NOT NULL CHECK (preferred_window IN ('morning', 'afternoon', 'evening')),
    status TEXT NOT NULL DEFAULT 'pending_confirmation' CHECK (status = 'pending_confirmation'),
    payment_status TEXT NOT NULL DEFAULT 'not_requested' CHECK (payment_status = 'not_requested'),
    request_key UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (member_id, request_key),
    FOREIGN KEY (member_id, dependent_id) REFERENCES member_dependents(member_id, id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX IF NOT EXISTS member_requests_preference_unique
    ON member_service_requests (member_id, dependent_id, service, mode, preferred_date, preferred_window)
    NULLS NOT DISTINCT;

CREATE INDEX IF NOT EXISTS member_requests_history_idx
    ON member_service_requests (member_id, dependent_id, created_at DESC, reference DESC);

COMMIT;
