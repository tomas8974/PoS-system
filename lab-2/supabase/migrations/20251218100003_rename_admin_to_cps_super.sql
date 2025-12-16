-- Migration: Rename admin user to cps_super for consistent naming
-- This runs after SUPER_ADMIN role is established

UPDATE users
SET email = 'cps_super', full_name = 'CPS Super Admin'
WHERE email = 'admin';
