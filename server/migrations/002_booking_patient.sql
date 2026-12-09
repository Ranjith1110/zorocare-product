ALTER TABLE user_service_bookings
    ADD COLUMN care_dependent_id integer REFERENCES user_dependents(id) ON DELETE SET NULL;
