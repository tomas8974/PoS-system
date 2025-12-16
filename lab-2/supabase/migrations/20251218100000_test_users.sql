-- Migration: Add test users for CPS merchant
-- Uses consistent naming: {prefix}_{role}{n}
-- NOTE: This migration runs BEFORE super_admin_role_enum.sql which drops is_super_admin

DO $$
DECLARE
    admin_password_hash TEXT;
    cps_merchant_id UUID;
    -- Bcrypt hash for password '123' (work factor 10)
    default_password_hash TEXT := '$2a$10$N9qo8uLOickgx2ZMRZoMy.MqrqB6Ldj8sLDZ1dEMYdN6oqCHWLXGy';
BEGIN
    -- Get the password hash from the admin user (all test users will use password '123')
    SELECT password_hash INTO admin_password_hash FROM users WHERE email = 'admin' LIMIT 1;
    SELECT merchant_id INTO cps_merchant_id FROM users WHERE email = 'admin' LIMIT 1;

    -- Use default hash if no admin user exists (fresh database)
    IF admin_password_hash IS NULL THEN
        admin_password_hash := default_password_hash;
    END IF;

    -- Skip if no merchant exists (need seed data first)
    IF cps_merchant_id IS NULL THEN
        RAISE NOTICE 'No admin user found - skipping test user creation. Run seed data migration first.';
        RETURN;
    END IF;

    -- Create CPS ADMINs (non-super)
    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, is_super_admin, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'cps_admin1', 'CPS Admin One', admin_password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_merchant_id, false, NOW(), NOW(), 0),
        (gen_random_uuid(), 'cps_admin2', 'CPS Admin Two', admin_password_hash, 'ADMIN', 'BEAUTY_SPA', 'ACTIVE', cps_merchant_id, false, NOW(), NOW(), 0)
    ON CONFLICT (email) DO NOTHING;

    -- Create CPS MANAGERs
    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, is_super_admin, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'cps_manager1', 'CPS Manager One', admin_password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', cps_merchant_id, false, NOW(), NOW(), 0),
        (gen_random_uuid(), 'cps_manager2', 'CPS Manager Two', admin_password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', cps_merchant_id, false, NOW(), NOW(), 0)
    ON CONFLICT (email) DO NOTHING;

    -- Create CPS EMPLOYEEs
    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, is_super_admin, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'cps_emp1', 'CPS Employee One', admin_password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', cps_merchant_id, false, NOW(), NOW(), 0),
        (gen_random_uuid(), 'cps_emp2', 'CPS Employee Two', admin_password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', cps_merchant_id, false, NOW(), NOW(), 0),
        (gen_random_uuid(), 'cps_emp3', 'CPS Employee Three', admin_password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', cps_merchant_id, false, NOW(), NOW(), 0),
        (gen_random_uuid(), 'cps_emp4', 'CPS Employee Four', admin_password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', cps_merchant_id, false, NOW(), NOW(), 0)
    ON CONFLICT (email) DO NOTHING;

END $$;

-- Summary: CPS Merchant users (password: 123)
-- cps_admin1, cps_admin2 (ADMIN)
-- cps_manager1, cps_manager2 (MANAGER)
-- cps_emp1, cps_emp2, cps_emp3, cps_emp4 (EMPLOYEE)
