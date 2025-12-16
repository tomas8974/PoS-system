-- Seed Data: Initial merchant and admin user for local development
-- This creates the base data that other migrations depend on
-- Password for all users: 123

-- Bcrypt hash for password '123' (work factor 10)
-- Generated with: htpasswd -nbBC 10 "" 123 | tr -d ':\n' | sed 's/$2y/$2a/'

DO $$
DECLARE
    password_hash TEXT := '$2a$10$N9qo8uLOickgx2ZMRZoMy.MqrqB6Ldj8sLDZ1dEMYdN6oqCHWLXGy';
    cps_merchant_id UUID;
    admin_user_id UUID;
BEGIN
    -- Check if merchant already exists
    SELECT id INTO cps_merchant_id FROM merchants WHERE name = 'CPS Admin' LIMIT 1;

    IF cps_merchant_id IS NULL THEN
        -- Create CPS merchant
        cps_merchant_id := gen_random_uuid();
        INSERT INTO merchants (id, name, email, phone, plan, created_at, updated_at, version)
        VALUES (cps_merchant_id, 'CPS Admin', 'cps@example.com', '+1234567890', 'PRO', NOW(), NOW(), 0);

        RAISE NOTICE 'Created CPS merchant with ID: %', cps_merchant_id;
    ELSE
        RAISE NOTICE 'CPS merchant already exists with ID: %', cps_merchant_id;
    END IF;

    -- Check if admin user already exists
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin') THEN
        admin_user_id := gen_random_uuid();
        INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
        VALUES (admin_user_id, 'admin', 'System Administrator', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_merchant_id, NOW(), NOW(), 0);

        RAISE NOTICE 'Created admin user with ID: %', admin_user_id;
    ELSE
        RAISE NOTICE 'Admin user already exists';
    END IF;

    -- Create food_manager if not exists
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = 'food_manager') THEN
        INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
        VALUES (gen_random_uuid(), 'food_manager', 'Food Manager', password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', cps_merchant_id, NOW(), NOW(), 0);
        RAISE NOTICE 'Created food_manager user';
    END IF;

    -- Create beauty_manager if not exists
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = 'beauty_manager') THEN
        INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
        VALUES (gen_random_uuid(), 'beauty_manager', 'Beauty Manager', password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', cps_merchant_id, NOW(), NOW(), 0);
        RAISE NOTICE 'Created beauty_manager user';
    END IF;

    -- Create employee if not exists
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = 'employee') THEN
        INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
        VALUES (gen_random_uuid(), 'employee', 'Test Employee', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', cps_merchant_id, NOW(), NOW(), 0);
        RAISE NOTICE 'Created employee user';
    END IF;

    -- Create stylist if not exists
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = 'stylist') THEN
        INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
        VALUES (gen_random_uuid(), 'stylist', 'Test Stylist', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', cps_merchant_id, NOW(), NOW(), 0);
        RAISE NOTICE 'Created stylist user';
    END IF;

END $$;

-- Summary of seed users (all with password: 123):
-- admin (ADMIN, FOOD_SERVICE)
-- food_manager (MANAGER, FOOD_SERVICE)
-- beauty_manager (MANAGER, BEAUTY_SPA)
-- employee (EMPLOYEE, FOOD_SERVICE)
-- stylist (EMPLOYEE, BEAUTY_SPA)
