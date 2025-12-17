-- Seed data for CPS POS System
-- All passwords: 123

-- Bcrypt hash for password '123' (work factor 10)

DO $$
DECLARE
    password_hash TEXT := '$2a$10$EqKcp1WFKVQISheBxkD4sOlKpFAMBznvNBKPHH4RmPNzPgHBWKHS2';

    -- Merchant IDs
    cps_food_id UUID := gen_random_uuid();
    cps_beauty_id UUID := gen_random_uuid();
    resto_id UUID := gen_random_uuid();
    spa_id UUID := gen_random_uuid();

    -- User IDs
    root_id UUID := gen_random_uuid();
    food_admin_id UUID := gen_random_uuid();
    beauty_admin_id UUID := gen_random_uuid();
    both_admin_id UUID := gen_random_uuid();
    food_manager_id UUID := gen_random_uuid();
    beauty_manager_id UUID := gen_random_uuid();
    employee_id UUID := gen_random_uuid();
    stylist_id UUID := gen_random_uuid();

    -- Restaurant Classic users
    resto_admin_id UUID := gen_random_uuid();
    resto_manager1_id UUID := gen_random_uuid();
    resto_manager2_id UUID := gen_random_uuid();
    resto_emp1_id UUID := gen_random_uuid();
    resto_emp2_id UUID := gen_random_uuid();
    resto_emp3_id UUID := gen_random_uuid();

    -- Spa Classic users
    spa_admin_id UUID := gen_random_uuid();
    spa_manager1_id UUID := gen_random_uuid();
    spa_manager2_id UUID := gen_random_uuid();
    spa_emp1_id UUID := gen_random_uuid();
    spa_emp2_id UUID := gen_random_uuid();
    spa_emp3_id UUID := gen_random_uuid();

BEGIN
    -- ============================================================
    -- MERCHANTS
    -- ============================================================

    INSERT INTO merchants (id, name, phone, email, plan, created_at, updated_at, version)
    VALUES
        (cps_food_id, 'CPS Food', '+1-555-1001', 'food@cps.test', 'PRO', NOW(), NOW(), 0),
        (cps_beauty_id, 'CPS Beauty', '+1-555-1002', 'beauty@cps.test', 'PRO', NOW(), NOW(), 0),
        (resto_id, 'Restaurant Classic', '+1-555-0101', 'contact@resto-classic.test', 'PRO', NOW(), NOW(), 0),
        (spa_id, 'Spa Classic', '+1-555-0102', 'contact@spa-classic.test', 'PRO', NOW(), NOW(), 0);

    -- ============================================================
    -- CPS USERS
    -- ============================================================

    -- Root (Super Admin) - username='root' makes this the super admin
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (root_id, 'root', 'root', 'Root Administrator', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO admins (id, created_at, updated_at)
    VALUES (root_id, NOW(), NOW());

    -- Food Admin
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (food_admin_id, 'food_admin', 'food_admin', 'Food Admin', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO admins (id, created_at, updated_at)
    VALUES (food_admin_id, NOW(), NOW());

    -- Beauty Admin
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (beauty_admin_id, 'beauty_admin', 'beauty_admin', 'Beauty Admin', password_hash, 'ADMIN', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0);

    INSERT INTO admins (id, created_at, updated_at)
    VALUES (beauty_admin_id, NOW(), NOW());

    -- Both Admin (can see CPS Food and CPS Beauty)
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (both_admin_id, 'both_admin', 'both_admin', 'Both Admin', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO admins (id, created_at, updated_at)
    VALUES (both_admin_id, NOW(), NOW());

    -- Food Manager
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (food_manager_id, 'food_manager', 'food_manager', 'Food Manager', password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO managers (id, merchant_id, created_at, updated_at)
    VALUES (food_manager_id, cps_food_id, NOW(), NOW());

    -- Beauty Manager
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (beauty_manager_id, 'beauty_manager', 'beauty_manager', 'Beauty Manager', password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0);

    INSERT INTO managers (id, merchant_id, created_at, updated_at)
    VALUES (beauty_manager_id, cps_beauty_id, NOW(), NOW());

    -- Employee (Food)
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (employee_id, 'employee', 'employee', 'Food Employee', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO employees (id, merchant_id, service_role, status, created_at, updated_at)
    VALUES (employee_id, cps_food_id, 'FOOD_SERVICE', 'ACTIVE', NOW(), NOW());

    -- Stylist (Beauty)
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (stylist_id, 'stylist', 'stylist', 'Stylist', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0);

    INSERT INTO employees (id, merchant_id, service_role, status, created_at, updated_at)
    VALUES (stylist_id, cps_beauty_id, 'BEAUTY_SPA', 'ACTIVE', NOW(), NOW());

    -- ============================================================
    -- RESTAURANT CLASSIC USERS
    -- ============================================================

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (resto_admin_id, 'resto_admin1', 'resto_admin1', 'Resto Admin One', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0);
    INSERT INTO admins (id) VALUES (resto_admin_id);

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (resto_manager1_id, 'resto_manager1', 'resto_manager1', 'Resto Manager One', password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0),
        (resto_manager2_id, 'resto_manager2', 'resto_manager2', 'Resto Manager Two', password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0);
    INSERT INTO managers (id, merchant_id) VALUES (resto_manager1_id, resto_id), (resto_manager2_id, resto_id);

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (resto_emp1_id, 'resto_emp1', 'resto_emp1', 'Resto Employee One', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0),
        (resto_emp2_id, 'resto_emp2', 'resto_emp2', 'Resto Employee Two', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0),
        (resto_emp3_id, 'resto_emp3', 'resto_emp3', 'Resto Employee Three', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0);
    INSERT INTO employees (id, merchant_id, service_role, status) VALUES
        (resto_emp1_id, resto_id, 'FOOD_SERVICE', 'ACTIVE'),
        (resto_emp2_id, resto_id, 'FOOD_SERVICE', 'ACTIVE'),
        (resto_emp3_id, resto_id, 'FOOD_SERVICE', 'ACTIVE');

    -- ============================================================
    -- SPA CLASSIC USERS
    -- ============================================================

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (spa_admin_id, 'spa_admin1', 'spa_admin1', 'Spa Admin One', password_hash, 'ADMIN', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0);
    INSERT INTO admins (id) VALUES (spa_admin_id);

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (spa_manager1_id, 'spa_manager1', 'spa_manager1', 'Spa Manager One', password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0),
        (spa_manager2_id, 'spa_manager2', 'spa_manager2', 'Spa Manager Two', password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0);
    INSERT INTO managers (id, merchant_id) VALUES (spa_manager1_id, spa_id), (spa_manager2_id, spa_id);

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (spa_emp1_id, 'spa_emp1', 'spa_emp1', 'Spa Employee One', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0),
        (spa_emp2_id, 'spa_emp2', 'spa_emp2', 'Spa Employee Two', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0),
        (spa_emp3_id, 'spa_emp3', 'spa_emp3', 'Spa Employee Three', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0);
    INSERT INTO employees (id, merchant_id, service_role, status) VALUES
        (spa_emp1_id, spa_id, 'BEAUTY_SPA', 'ACTIVE'),
        (spa_emp2_id, spa_id, 'BEAUTY_SPA', 'ACTIVE'),
        (spa_emp3_id, spa_id, 'BEAUTY_SPA', 'ACTIVE');

    -- ============================================================
    -- ADMIN MERCHANT VISIBILITY
    -- ============================================================

    -- food_admin can see CPS Food only
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (food_admin_id, cps_food_id);

    -- beauty_admin can see CPS Beauty only
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (beauty_admin_id, cps_beauty_id);

    -- both_admin can see both CPS Food and CPS Beauty
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (both_admin_id, cps_food_id);
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (both_admin_id, cps_beauty_id);

    -- resto_admin1 can see Restaurant Classic
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (resto_admin_id, resto_id);

    -- spa_admin1 can see Spa Classic
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (spa_admin_id, spa_id);

    -- ============================================================
    -- GIFT CARDS (Discounts with reusable=false)
    -- ============================================================

    INSERT INTO discounts (id, name, code, discount_type, discount_value, is_active, reusable, merchant_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'Gift Card $10', 'GIFT10', 'FIXED_AMOUNT', 10.00, true, false, cps_food_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Gift Card $25', 'GIFT25', 'FIXED_AMOUNT', 25.00, true, false, cps_food_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Gift Card $50', 'GIFT50', 'FIXED_AMOUNT', 50.00, true, false, cps_food_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Gift Card $100', 'GIFT100', 'FIXED_AMOUNT', 100.00, true, false, cps_food_id, NOW(), NOW(), 0);

END $$;

-- ============================================================
-- SUMMARY
-- ============================================================
--
-- Merchants:
--   - CPS Food (PRO)
--   - CPS Beauty (PRO)
--   - Restaurant Classic (PRO)
--   - Spa Classic (PRO)
--
-- Users (all passwords: password):
--   root           - Super Admin (username='root')
--   food_admin     - ADMIN, CPS Food
--   beauty_admin   - ADMIN, CPS Beauty
--   both_admin     - ADMIN, CPS Food + CPS Beauty
--   food_manager   - MANAGER, CPS Food
--   beauty_manager - MANAGER, CPS Beauty
--   employee       - EMPLOYEE, CPS Food
--   stylist        - EMPLOYEE, CPS Beauty
--   resto_admin1   - ADMIN, Restaurant Classic
--   resto_manager1 - MANAGER, Restaurant Classic
--   resto_manager2 - MANAGER, Restaurant Classic
--   resto_emp1-3   - EMPLOYEE, Restaurant Classic
--   spa_admin1     - ADMIN, Spa Classic
--   spa_manager1   - MANAGER, Spa Classic
--   spa_manager2   - MANAGER, Spa Classic
--   spa_emp1-3     - EMPLOYEE, Spa Classic
--
-- Gift Cards: GIFT10, GIFT25, GIFT50, GIFT100
