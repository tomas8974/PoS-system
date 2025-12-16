-- Migration: Add Restaurant Classic and Spa Classic merchants with users
-- Uses consistent naming: {prefix}_{role}{n}
-- NOTE: This runs AFTER super_admin_role_enum.sql, so is_super_admin column no longer exists

DO $$
DECLARE
    admin_password_hash TEXT;
    resto_merchant_id UUID;
    spa_merchant_id UUID;
BEGIN
    -- Get the password hash from admin user (all test users will use password '123')
    SELECT password_hash INTO admin_password_hash FROM users WHERE email = 'admin' LIMIT 1;

    -- Generate UUIDs for new merchants
    resto_merchant_id := gen_random_uuid();
    spa_merchant_id := gen_random_uuid();

    -- ========== Create Merchants ==========

    INSERT INTO merchants (id, name, phone, email, plan, created_at, updated_at, version)
    VALUES (resto_merchant_id, 'Restaurant Classic', '+1-555-0101', 'contact@resto-classic.test', 'PRO', NOW(), NOW(), 0)
    ON CONFLICT DO NOTHING;

    INSERT INTO merchants (id, name, phone, email, plan, created_at, updated_at, version)
    VALUES (spa_merchant_id, 'Spa Classic', '+1-555-0102', 'contact@spa-classic.test', 'PRO', NOW(), NOW(), 0)
    ON CONFLICT DO NOTHING;

    -- ========== Restaurant Classic Users (FOOD_SERVICE) ==========

    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'resto_admin1', 'Resto Admin One', admin_password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', resto_merchant_id, NOW(), NOW(), 0)
    ON CONFLICT (email) DO NOTHING;

    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'resto_manager1', 'Resto Manager One', admin_password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', resto_merchant_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'resto_manager2', 'Resto Manager Two', admin_password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', resto_merchant_id, NOW(), NOW(), 0)
    ON CONFLICT (email) DO NOTHING;

    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'resto_emp1', 'Resto Employee One', admin_password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', resto_merchant_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'resto_emp2', 'Resto Employee Two', admin_password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', resto_merchant_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'resto_emp3', 'Resto Employee Three', admin_password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', resto_merchant_id, NOW(), NOW(), 0)
    ON CONFLICT (email) DO NOTHING;

    -- ========== Spa Classic Users (BEAUTY_SPA) ==========

    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'spa_admin1', 'Spa Admin One', admin_password_hash, 'ADMIN', 'BEAUTY_SPA', 'ACTIVE', spa_merchant_id, NOW(), NOW(), 0)
    ON CONFLICT (email) DO NOTHING;

    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'spa_manager1', 'Spa Manager One', admin_password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', spa_merchant_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'spa_manager2', 'Spa Manager Two', admin_password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', spa_merchant_id, NOW(), NOW(), 0)
    ON CONFLICT (email) DO NOTHING;

    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'spa_emp1', 'Spa Employee One', admin_password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', spa_merchant_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'spa_emp2', 'Spa Employee Two', admin_password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', spa_merchant_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'spa_emp3', 'Spa Employee Three', admin_password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', spa_merchant_id, NOW(), NOW(), 0)
    ON CONFLICT (email) DO NOTHING;

END $$;

-- Summary:
-- MERCHANT: Restaurant Classic - resto_admin1, resto_manager1-2, resto_emp1-3
-- MERCHANT: Spa Classic - spa_admin1, spa_manager1-2, spa_emp1-3
-- All passwords: 123
