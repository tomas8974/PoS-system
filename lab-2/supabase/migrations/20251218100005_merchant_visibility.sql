-- Migration: Add merchant visibility control for admins
-- Creates admin_merchants junction table
-- Renames existing CPS Admin to CPS Food, creates CPS Beauty

-- ========== Step 1: Create admin_merchants junction table ==========
CREATE TABLE IF NOT EXISTS admin_merchants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    merchant_id UUID NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(admin_id, merchant_id)
);

CREATE INDEX IF NOT EXISTS idx_admin_merchants_admin_id ON admin_merchants(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_merchants_merchant_id ON admin_merchants(merchant_id);

-- ========== Step 2: Rename existing merchant and create new ones ==========
DO $$
DECLARE
    cps_food_id UUID;
    cps_beauty_id UUID;
    admin_password_hash TEXT;
BEGIN
    -- Get the existing CPS Admin merchant ID - this becomes CPS Food
    SELECT merchant_id INTO cps_food_id FROM users WHERE email = 'admin' OR email = 'cps_super' LIMIT 1;

    -- Rename it to CPS Food
    UPDATE merchants SET name = 'CPS Food', email = 'food@cps.test' WHERE id = cps_food_id;

    -- Get password hash
    SELECT password_hash INTO admin_password_hash FROM users WHERE email = 'admin' OR email = 'cps_super' LIMIT 1;

    -- Create CPS Beauty merchant
    cps_beauty_id := gen_random_uuid();
    INSERT INTO merchants (id, name, phone, email, plan, created_at, updated_at, version)
    VALUES (cps_beauty_id, 'CPS Beauty', '+1-555-1002', 'beauty@cps.test', 'PRO', NOW(), NOW(), 0)
    ON CONFLICT DO NOTHING;

    -- ========== Step 3: Create Admin users ==========

    -- Create food_admin (ADMIN for CPS Food only)
    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'food_admin', 'Food Admin', admin_password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0)
    ON CONFLICT (email) DO UPDATE SET merchant_id = EXCLUDED.merchant_id, role = 'ADMIN';

    -- Create beauty_admin (ADMIN for CPS Beauty only)
    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'beauty_admin', 'Beauty Admin', admin_password_hash, 'ADMIN', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0)
    ON CONFLICT (email) DO UPDATE SET merchant_id = EXCLUDED.merchant_id, role = 'ADMIN';

    -- Create both_admin (ADMIN for both CPS Food and CPS Beauty)
    INSERT INTO users (id, email, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'both_admin', 'Both Admin', admin_password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0)
    ON CONFLICT (email) DO UPDATE SET merchant_id = EXCLUDED.merchant_id, role = 'ADMIN';

    -- ========== Step 4: Update employees to correct merchants ==========
    -- Beauty employees go to CPS Beauty
    UPDATE users SET merchant_id = cps_beauty_id WHERE email = 'stylist';
    UPDATE users SET merchant_id = cps_beauty_id WHERE email = 'beauty_manager';
    UPDATE users SET merchant_id = cps_beauty_id WHERE email LIKE 'cps_%' AND employee_type = 'BEAUTY_SPA';

    -- Food employees stay in CPS Food (already there)

    -- ========== Step 5: Populate admin_merchants junction table ==========

    -- food_admin can access CPS Food only
    INSERT INTO admin_merchants (admin_id, merchant_id)
    SELECT id, cps_food_id FROM users WHERE email = 'food_admin'
    ON CONFLICT DO NOTHING;

    -- beauty_admin can access CPS Beauty only
    INSERT INTO admin_merchants (admin_id, merchant_id)
    SELECT id, cps_beauty_id FROM users WHERE email = 'beauty_admin'
    ON CONFLICT DO NOTHING;

    -- both_admin can access both CPS Food and CPS Beauty
    INSERT INTO admin_merchants (admin_id, merchant_id)
    SELECT id, cps_food_id FROM users WHERE email = 'both_admin'
    ON CONFLICT DO NOTHING;

    INSERT INTO admin_merchants (admin_id, merchant_id)
    SELECT id, cps_beauty_id FROM users WHERE email = 'both_admin'
    ON CONFLICT DO NOTHING;

    -- Also give resto_admin1 and spa_admin1 access to their merchants
    INSERT INTO admin_merchants (admin_id, merchant_id)
    SELECT u.id, u.merchant_id FROM users u WHERE u.email = 'resto_admin1'
    ON CONFLICT DO NOTHING;

    INSERT INTO admin_merchants (admin_id, merchant_id)
    SELECT u.id, u.merchant_id FROM users u WHERE u.email = 'spa_admin1'
    ON CONFLICT DO NOTHING;

END $$;

-- ========== Summary ==========
-- Merchants: CPS Food (renamed from CPS Admin), CPS Beauty (new), Restaurant Classic, Spa Classic
--
-- Users:
--   cps_super (SUPER_ADMIN) → sees ALL merchants
--   food_admin (ADMIN) → CPS Food only
--   beauty_admin (ADMIN) → CPS Beauty only
--   both_admin (ADMIN) → CPS Food + CPS Beauty
--   food_manager (MANAGER) → CPS Food (no selector)
--   beauty_manager (MANAGER) → CPS Beauty (no selector)
--   employee (EMPLOYEE) → CPS Food
--   stylist (EMPLOYEE) → CPS Beauty
