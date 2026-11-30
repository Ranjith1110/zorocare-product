-- Run with psql -v ON_ERROR_STOP=1 after verifying the target database.
BEGIN;
SELECT pg_advisory_xact_lock(1389016018, 1);

CREATE TABLE IF NOT EXISTS super_admins (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(100) DEFAULT 'Super Admin',
        role VARCHAR(50) DEFAULT 'superadmin',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(20),
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'Admin',
        status VARCHAR(20) DEFAULT 'Active',
        permissions JSONB DEFAULT '{}'::jsonb,
        last_login TIMESTAMP,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS insurance_brokers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        spoc_name VARCHAR(255),
        email VARCHAR(255) UNIQUE NOT NULL,
        contact VARCHAR(50),
        location VARCHAR(255),
        pincode VARCHAR(20),
        irdia_number VARCHAR(100),
        logo_url TEXT,
        password VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'Active',
        policies_sold INTEGER DEFAULT 0,
        corporates_count INTEGER DEFAULT 0,
        total_users INTEGER DEFAULT 0,
        total_premium VARCHAR(50) DEFAULT '₹0',
        permissions JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS corporates (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        spoc_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        contact VARCHAR(50) NOT NULL,
        location VARCHAR(255) NOT NULL,
        employee_count VARCHAR(50) NOT NULL,
        logo_url TEXT,
        password VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'Active',
        broker_assigned VARCHAR(255) DEFAULT 'Not Assigned',
        premium VARCHAR(50) DEFAULT '₹0',
        permissions JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

CREATE TABLE IF NOT EXISTS platform_users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        employee_id VARCHAR(100),
        phone VARCHAR(50) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        dependent_type VARCHAR(100) DEFAULT 'Self',
        location VARCHAR(255) DEFAULT '',
        pincode VARCHAR(20) DEFAULT '',
        password VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'Active',
        type VARCHAR(50) DEFAULT 'Direct',
        organization VARCHAR(255) DEFAULT 'Individual',
        dependents INTEGER DEFAULT 0,
        permissions JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

ALTER TABLE platform_users 
    ADD COLUMN IF NOT EXISTS dependent_type VARCHAR(100) DEFAULT 'Self',
    ADD COLUMN IF NOT EXISTS employee_id VARCHAR(100),
    ADD COLUMN IF NOT EXISTS location VARCHAR(255) DEFAULT '',
    ADD COLUMN IF NOT EXISTS pincode VARCHAR(20) DEFAULT '',
    ADD COLUMN IF NOT EXISTS type VARCHAR(50) DEFAULT 'Direct',
    ADD COLUMN IF NOT EXISTS organization VARCHAR(255) DEFAULT 'Individual',
    ADD COLUMN IF NOT EXISTS dependents INTEGER DEFAULT 0;

CREATE TABLE IF NOT EXISTS admin_activities (
        id SERIAL PRIMARY KEY,
        admin_name VARCHAR(100) NOT NULL,
        action VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'Super Admin',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

COMMIT;
