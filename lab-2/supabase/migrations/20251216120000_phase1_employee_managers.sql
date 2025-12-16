-- Migration: Phase 1 - Employee-Manager Relationships
-- Adds many-to-many relationship between employees and managers

-- ============================================
-- PHASE 1: Employee-Manager Junction Table
-- ============================================

-- Junction table for many-to-many manager-employee relationship
CREATE TABLE employee_managers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    manager_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP(6) NOT NULL DEFAULT NOW(),
    UNIQUE(employee_id, manager_id),
    CHECK (employee_id != manager_id)
);

-- Indexes for efficient lookups
CREATE INDEX idx_employee_managers_employee ON employee_managers(employee_id);
CREATE INDEX idx_employee_managers_manager ON employee_managers(manager_id);

-- ============================================
-- TEST DATA: Managers
-- ============================================

-- Insert MANAGER for food-service (will manage 'employee' user)
INSERT INTO users (id, merchant_id, email, full_name, role, employee_type, password_hash, status, created_at)
SELECT
    gen_random_uuid(),
    m.id,
    'food_manager',
    'Food Manager',
    'MANAGER',
    'FOOD_SERVICE',
    '$2a$10$N9qo8uLOickgx2ZMRZoMy.Mrq4L0sEXbPqTG3yqxQhjZGXvVRK7Ue', -- password: 123
    'ACTIVE',
    NOW()
FROM merchants m
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'food_manager')
LIMIT 1;

-- Insert MANAGER for beauty-spa (will manage 'stylist' user)
INSERT INTO users (id, merchant_id, email, full_name, role, employee_type, password_hash, status, created_at)
SELECT
    gen_random_uuid(),
    m.id,
    'beauty_manager',
    'Beauty Manager',
    'MANAGER',
    'BEAUTY_SPA',
    '$2a$10$N9qo8uLOickgx2ZMRZoMy.Mrq4L0sEXbPqTG3yqxQhjZGXvVRK7Ue', -- password: 123
    'ACTIVE',
    NOW()
FROM merchants m
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'beauty_manager')
LIMIT 1;

-- Assign 'employee' to 'food_manager'
INSERT INTO employee_managers (employee_id, manager_id)
SELECT e.id, m.id
FROM users e, users m
WHERE e.email = 'employee' AND m.email = 'food_manager'
AND NOT EXISTS (
    SELECT 1 FROM employee_managers em
    WHERE em.employee_id = e.id AND em.manager_id = m.id
);

-- Assign 'stylist' to 'beauty_manager'
INSERT INTO employee_managers (employee_id, manager_id)
SELECT e.id, m.id
FROM users e, users m
WHERE e.email = 'stylist' AND m.email = 'beauty_manager'
AND NOT EXISTS (
    SELECT 1 FROM employee_managers em
    WHERE em.employee_id = e.id AND em.manager_id = m.id
);
