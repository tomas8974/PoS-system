-- Role Migration: OWNER -> ADMIN, Remove USER role
-- This migration changes the role structure from (OWNER, MANAGER, EMPLOYEE, USER)
-- to (ADMIN, MANAGER, EMPLOYEE)

-- 1. Drop the old constraint FIRST (so we can use ADMIN value)
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;

-- 2. Delete all users with USER role
DELETE FROM public.users WHERE role = 'USER';

-- 3. Rename OWNER to ADMIN in existing user records
UPDATE public.users SET role = 'ADMIN' WHERE role = 'OWNER';

-- 4. Add the new constraint
ALTER TABLE public.users ADD CONSTRAINT users_role_check
    CHECK (((role)::text = ANY ((ARRAY['ADMIN'::character varying, 'MANAGER'::character varying, 'EMPLOYEE'::character varying])::text[])));
