-- Safe deletion for Service Catalog records. A record that has history is archived instead of deleted:
-- archived_at hides it from active listings and the existing "active" flag keeps it out of new workflows.
-- Additive only; no data is changed.
ALTER TABLE care_doctors ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE care_stores ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE care_inventory ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE care_providers ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE care_health_packages ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE care_programs ADD COLUMN IF NOT EXISTS archived_at timestamptz;
