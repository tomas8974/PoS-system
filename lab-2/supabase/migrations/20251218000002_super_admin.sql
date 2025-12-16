-- Migration: Add is_super_admin flag to users
-- Super-admins can manage other ADMIN accounts.
-- Regular ADMINs can only manage MANAGER and EMPLOYEE accounts.

ALTER TABLE users ADD COLUMN is_super_admin BOOLEAN NOT NULL DEFAULT false;

-- Set the first admin as super-admin
UPDATE users SET is_super_admin = true WHERE email = 'admin';

COMMENT ON COLUMN users.is_super_admin IS 'Super-admin flag: true = can manage other ADMINs, false = can only manage MANAGER/EMPLOYEE';
