-- Migration: User Schema Refactoring - Schema Changes
-- Purpose: Split users table into role-specific tables with shared UUID strategy
-- This migration creates new tables and adds new columns (non-destructive)

-- ============================================
-- STEP 1: Add new columns to users table
-- ============================================

-- Add username column (will be populated from email in data migration)
ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(255);

-- Add phone_number column
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(50);

-- Add role_id column (will reference role-specific tables, same as id)
ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id UUID;

-- ============================================
-- STEP 2: Create EMPLOYEES table
-- ============================================

CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
    service_role VARCHAR(50) CHECK (service_role IN ('FOOD_SERVICE', 'BEAUTY_SPA')),
    hire_date TIMESTAMP,
    salary DECIMAL(10,2),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'INACTIVE', 'TERMINATED')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for employees table
CREATE INDEX IF NOT EXISTS idx_employees_merchant_id ON employees(merchant_id);
CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status);
CREATE INDEX IF NOT EXISTS idx_employees_service_role ON employees(service_role);

-- ============================================
-- STEP 3: Create MANAGERS table
-- ============================================

CREATE TABLE IF NOT EXISTS managers (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for managers table
CREATE INDEX IF NOT EXISTS idx_managers_merchant_id ON managers(merchant_id);

-- ============================================
-- STEP 4: Create ADMINS table
-- ============================================

CREATE TABLE IF NOT EXISTS admins (
    id UUID PRIMARY KEY,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- STEP 5: Create MANAGER_ADMINS junction table
-- ============================================
-- This table tracks which Admins supervise which Managers

CREATE TABLE IF NOT EXISTS manager_admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    manager_id UUID NOT NULL REFERENCES managers(id) ON DELETE CASCADE,
    admin_id UUID NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT uk_manager_admins UNIQUE(manager_id, admin_id)
);

-- Indexes for manager_admins table
CREATE INDEX IF NOT EXISTS idx_manager_admins_manager_id ON manager_admins(manager_id);
CREATE INDEX IF NOT EXISTS idx_manager_admins_admin_id ON manager_admins(admin_id);

-- ============================================
-- STEP 6: Add foreign key constraints
-- ============================================

-- employees.id references users.id
ALTER TABLE employees
    DROP CONSTRAINT IF EXISTS fk_employees_user;
ALTER TABLE employees
    ADD CONSTRAINT fk_employees_user
    FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE;

-- managers.id references users.id
ALTER TABLE managers
    DROP CONSTRAINT IF EXISTS fk_managers_user;
ALTER TABLE managers
    ADD CONSTRAINT fk_managers_user
    FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE;

-- admins.id references users.id
ALTER TABLE admins
    DROP CONSTRAINT IF EXISTS fk_admins_user;
ALTER TABLE admins
    ADD CONSTRAINT fk_admins_user
    FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE;

-- ============================================
-- STEP 7: Update employee_managers to reference employees and managers tables
-- ============================================

-- Note: We keep the existing employee_managers table but it will now reference:
-- employee_id -> employees.id (employees only)
-- manager_id -> managers.id (managers only)
-- The data migration will ensure integrity

-- ============================================
-- Summary of changes:
-- - Added: users.username, users.phone_number, users.role_id
-- - Created: employees, managers, admins tables
-- - Created: manager_admins junction table
-- - Added foreign key constraints
-- ============================================
