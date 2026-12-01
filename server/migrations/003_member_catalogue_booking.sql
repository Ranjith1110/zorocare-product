BEGIN;
SELECT pg_advisory_xact_lock(1389016018, 3);

CREATE TABLE IF NOT EXISTS member_offerings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service TEXT NOT NULL CHECK (service IN ('teleconsultation', 'lab-tests', 'wellness', 'care-programs', 'dental', 'eye-care')),
    option_label VARCHAR(120) NOT NULL CHECK (btrim(option_label) <> ''),
    title VARCHAR(160) NOT NULL CHECK (btrim(title) <> ''),
    description VARCHAR(700) NOT NULL CHECK (btrim(description) <> ''),
    provider VARCHAR(160) NOT NULL CHECK (btrim(provider) <> ''),
    location VARCHAR(255) NOT NULL CHECK (btrim(location) <> ''),
    amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0),
    currency CHAR(3) NOT NULL CHECK (currency = 'INR'),
    booking_policy TEXT NOT NULL CHECK (booking_policy IN ('request_only', 'payment_required')),
    published BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS member_offerings_discovery_idx ON member_offerings (service, title, id) WHERE published;

CREATE TABLE IF NOT EXISTS member_offering_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offering_id UUID NOT NULL REFERENCES member_offerings(id) ON DELETE RESTRICT,
    starts_at TIMESTAMPTZ NOT NULL CHECK (isfinite(starts_at)),
    enabled BOOLEAN NOT NULL DEFAULT false,
    UNIQUE (offering_id, id),
    UNIQUE (offering_id, starts_at)
);

ALTER TABLE member_service_requests
    ADD COLUMN IF NOT EXISTS offering_id UUID,
    ADD COLUMN IF NOT EXISTS slot_id UUID,
    ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS offering_title VARCHAR(160),
    ADD COLUMN IF NOT EXISTS provider VARCHAR(160),
    ADD COLUMN IF NOT EXISTS location VARCHAR(255),
    ADD COLUMN IF NOT EXISTS amount_minor INTEGER,
    ADD COLUMN IF NOT EXISTS currency CHAR(3),
    ALTER COLUMN collection_address DROP NOT NULL,
    ALTER COLUMN preferred_date DROP NOT NULL,
    ALTER COLUMN preferred_window DROP NOT NULL,
    DROP CONSTRAINT IF EXISTS member_service_requests_service_check,
    DROP CONSTRAINT IF EXISTS member_service_requests_mode_check,
    DROP CONSTRAINT IF EXISTS member_service_requests_status_check,
    DROP CONSTRAINT IF EXISTS member_service_requests_payment_status_check,
    DROP CONSTRAINT IF EXISTS member_service_requests_booking_shape,
    DROP CONSTRAINT IF EXISTS member_service_requests_catalogue_slot_fk,
    DROP CONSTRAINT IF EXISTS member_service_requests_booking_status,
    DROP CONSTRAINT IF EXISTS member_service_requests_booking_payment_status,
    ADD CONSTRAINT member_service_requests_catalogue_slot_fk
        FOREIGN KEY (offering_id, slot_id) REFERENCES member_offering_slots(offering_id, id) ON DELETE RESTRICT,
    ADD CONSTRAINT member_service_requests_booking_shape CHECK (
        (service = 'lab-tests' AND mode = 'home-collection'
            AND collection_address IS NOT NULL AND preferred_date IS NOT NULL AND preferred_window IS NOT NULL
            AND offering_id IS NULL AND slot_id IS NULL AND scheduled_at IS NULL AND offering_title IS NULL
            AND provider IS NULL AND location IS NULL AND amount_minor IS NULL AND currency IS NULL)
        OR
        (service IN ('teleconsultation', 'lab-tests', 'wellness', 'care-programs', 'dental', 'eye-care') AND mode = 'catalogue'
            AND collection_address IS NULL AND preferred_date IS NULL AND preferred_window IS NULL
            AND offering_id IS NOT NULL AND slot_id IS NOT NULL AND scheduled_at IS NOT NULL AND offering_title IS NOT NULL
            AND provider IS NOT NULL AND location IS NOT NULL AND amount_minor IS NOT NULL AND amount_minor >= 0
            AND currency IS NOT NULL AND currency = 'INR')
    ),
    ADD CONSTRAINT member_service_requests_booking_status
        CHECK (status IN ('pending_confirmation', 'confirmed', 'upcoming', 'ongoing', 'completed', 'cancelled', 'failed')),
    ADD CONSTRAINT member_service_requests_booking_payment_status
        CHECK (payment_status IN ('not_requested', 'pending', 'paid', 'failed', 'refunded'));

-- The previous index treated every catalogue request as the same NULL preference.
DROP INDEX IF EXISTS member_requests_preference_unique;
CREATE UNIQUE INDEX member_requests_preference_unique
    ON member_service_requests (member_id, dependent_id, service, mode, preferred_date, preferred_window)
    NULLS NOT DISTINCT WHERE mode = 'home-collection' AND status NOT IN ('cancelled', 'failed');

CREATE UNIQUE INDEX IF NOT EXISTS member_requests_slot_unique ON member_service_requests (slot_id)
    WHERE slot_id IS NOT NULL AND status NOT IN ('cancelled', 'failed');

COMMIT;
