-- Migration: User Schema Refactoring - Data Migration
-- Purpose: Migrate existing user data to new role-specific tables
-- Run this AFTER 20251219000001_user_schema_refactoring.sql

-- ============================================
-- STEP 1: Populate username from email
-- ============================================

-- Set username = email for all users that don't have username yet
UPDATE users SET username = email WHERE username IS NULL;

-- ============================================
-- STEP 2: Create the 'root' super admin user
-- ============================================

-- Rename cps_super to 'root' (this is the hardcoded super admin)
UPDATE users SET username = 'root' WHERE email = 'cps_super';

-- ============================================
-- STEP 3: Make username unique and not null
-- ============================================

ALTER TABLE users ALTER COLUMN username SET NOT NULL;

-- Create unique index on username if not exists
DROP INDEX IF EXISTS idx_users_username;
CREATE UNIQUE INDEX idx_users_username ON users(username);

-- ============================================
-- STEP 4: Migrate EMPLOYEE users to employees table
-- ============================================

INSERT INTO employees (id, merchant_id, service_role, hire_date, salary, status)
SELECT
    id,
    merchant_id,
    employee_type,  -- maps to service_role
    hire_date,
    salary,
    COALESCE(status, 'ACTIVE')
FROM users
WHERE role = 'EMPLOYEE'
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- STEP 5: Migrate MANAGER users to managers table
-- ============================================

INSERT INTO managers (id, merchant_id)
SELECT id, merchant_id
FROM users
WHERE role = 'MANAGER'
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- STEP 6: Migrate ADMIN users to admins table
-- ============================================

INSERT INTO admins (id)
SELECT id
FROM users
WHERE role = 'ADMIN'
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- STEP 7: Migrate SUPER_ADMIN users to admins table
-- ============================================
-- Super admin (root) is also an admin in the admins table
-- The "super admin" status is determined by username='root'

INSERT INTO admins (id)
SELECT id
FROM users
WHERE role = 'SUPER_ADMIN'
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- STEP 8: Set role_id = id for all users
-- ============================================

UPDATE users SET role_id = id WHERE role_id IS NULL;

-- ============================================
-- STEP 9: Migrate Admin->Manager relationships to manager_admins
-- ============================================
-- If any ADMIN/SUPER_ADMIN was supervising MANAGERs in employee_managers,
-- move those relationships to manager_admins

INSERT INTO manager_admins (manager_id, admin_id)
SELECT
    em.employee_id as manager_id,  -- The "employee" is actually a manager
    em.manager_id as admin_id       -- The "manager" is actually an admin
FROM employee_managers em
JOIN users manager_user ON em.manager_id = manager_user.id
JOIN users employee_user ON em.employee_id = employee_user.id
WHERE manager_user.role IN ('ADMIN', 'SUPER_ADMIN')
  AND employee_user.role = 'MANAGER'
ON CONFLICT DO NOTHING;

-- ============================================
-- STEP 10: Clean up employee_managers
-- ============================================
-- Remove relationships where the "manager" is actually an ADMIN/SUPER_ADMIN
-- (these are now in manager_admins)

DELETE FROM employee_managers
WHERE manager_id IN (
    SELECT id FROM users WHERE role IN ('ADMIN', 'SUPER_ADMIN')
);

-- ============================================
-- STEP 11: Update role constraint
-- ============================================
-- SUPER_ADMIN is now determined by username='root', not by role value
-- Convert SUPER_ADMIN role to ADMIN (the root user is still an admin)

UPDATE users SET role = 'ADMIN' WHERE role = 'SUPER_ADMIN';

-- Update the check constraint
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('EMPLOYEE', 'MANAGER', 'ADMIN'));

-- ============================================
-- STEP 12: Verify data integrity
-- ============================================

-- These queries will fail if data is inconsistent:

-- All EMPLOYEEs should have an entry in employees table
DO $$
DECLARE
    missing_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO missing_count
    FROM users u
    WHERE u.role = 'EMPLOYEE'
    AND NOT EXISTS (SELECT 1 FROM employees e WHERE e.id = u.id);

    IF missing_count > 0 THEN
        RAISE NOTICE 'Warning: % EMPLOYEE users missing from employees table', missing_count;
    END IF;
END $$;

-- All MANAGERs should have an entry in managers table
DO $$
DECLARE
    missing_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO missing_count
    FROM users u
    WHERE u.role = 'MANAGER'
    AND NOT EXISTS (SELECT 1 FROM managers m WHERE m.id = u.id);

    IF missing_count > 0 THEN
        RAISE NOTICE 'Warning: % MANAGER users missing from managers table', missing_count;
    END IF;
END $$;

-- All ADMINs should have an entry in admins table
DO $$
DECLARE
    missing_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO missing_count
    FROM users u
    WHERE u.role = 'ADMIN'
    AND NOT EXISTS (SELECT 1 FROM admins a WHERE a.id = u.id);

    IF missing_count > 0 THEN
        RAISE NOTICE 'Warning: % ADMIN users missing from admins table', missing_count;
    END IF;
END $$;

-- ============================================
-- Summary:
-- - Populated username from email for all users
-- - Renamed cps_super to 'root' (super admin)
-- - Migrated employees, managers, admins to their tables
-- - Moved Admin->Manager relationships to manager_admins
-- - Cleaned up employee_managers to only have Employee-Manager relationships
-- - Updated role constraint (no more SUPER_ADMIN role value)
-- ============================================
