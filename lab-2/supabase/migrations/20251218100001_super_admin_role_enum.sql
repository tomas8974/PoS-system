-- Migration: Add SUPER_ADMIN role and remove is_super_admin flag
-- The role column is VARCHAR with a CHECK constraint, not an enum type

-- Step 1: Drop the existing role CHECK constraint
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

-- Step 2: Add new CHECK constraint that includes SUPER_ADMIN
ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role::text = ANY (ARRAY['SUPER_ADMIN'::varchar, 'ADMIN'::varchar, 'OWNER'::varchar, 'MANAGER'::varchar, 'EMPLOYEE'::varchar, 'USER'::varchar]::text[]));

-- Step 3: Migrate existing super admins to SUPER_ADMIN role
-- Users with is_super_admin = true become SUPER_ADMIN
UPDATE users
SET role = 'SUPER_ADMIN'
WHERE is_super_admin = true AND role = 'ADMIN';

-- Step 4: Drop the is_super_admin column (no longer needed)
ALTER TABLE users DROP COLUMN IF EXISTS is_super_admin;
