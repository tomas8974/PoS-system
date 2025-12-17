-- Complete seed data for CPS POS System
-- Adds missing data for: order_lines, order_payments, reservations, refunds, employee_managers, action_logs
-- Drops unused tables: product_variations, manager_admins

DO $$
DECLARE
    -- Merchants (lookup by name)
    cps_food_id UUID;
    cps_beauty_id UUID;
    resto_id UUID;
    spa_id UUID;

    -- Users (lookup by username)
    employee_id UUID;
    stylist_id UUID;
    food_manager_id UUID;
    beauty_manager_id UUID;
    resto_manager1_id UUID;
    resto_manager2_id UUID;
    resto_emp1_id UUID;
    resto_emp2_id UUID;
    resto_emp3_id UUID;
    spa_manager1_id UUID;
    spa_emp1_id UUID;
    spa_emp2_id UUID;

    -- Products (lookup by sku)
    classic_burger_id UUID;
    fries_id UUID;
    soda_id UUID;
    pepperoni_id UUID;
    steak_id UUID;
    pasta_id UUID;

    -- Services (lookup by name + merchant)
    haircut_id UUID;
    massage_id UUID;
    manicure_id UUID;
    swedish_massage_id UUID;

    -- Tax rates (lookup by merchant)
    cps_food_tax_id UUID;
    cps_beauty_tax_id UUID;
    resto_tax_id UUID;

    -- Orders (lookup by merchant + status)
    order1_id UUID;
    order2_id UUID;
    order3_id UUID;

    -- Generated IDs for new records
    payment1_id UUID := gen_random_uuid();
    payment2_id UUID := gen_random_uuid();
    refund1_id UUID := gen_random_uuid();
    reservation1_id UUID := gen_random_uuid();
    reservation2_id UUID := gen_random_uuid();
    reservation3_id UUID := gen_random_uuid();

BEGIN
    -- ============================================================
    -- LOOKUP EXISTING IDs
    -- ============================================================

    -- Merchants
    SELECT id INTO cps_food_id FROM merchants WHERE name = 'CPS Food';
    SELECT id INTO cps_beauty_id FROM merchants WHERE name = 'CPS Beauty';
    SELECT id INTO resto_id FROM merchants WHERE name = 'Restaurant Classic';
    SELECT id INTO spa_id FROM merchants WHERE name = 'Spa Classic';

    -- Users
    SELECT id INTO employee_id FROM users WHERE username = 'employee';
    SELECT id INTO stylist_id FROM users WHERE username = 'stylist';
    SELECT id INTO food_manager_id FROM users WHERE username = 'food_manager';
    SELECT id INTO beauty_manager_id FROM users WHERE username = 'beauty_manager';
    SELECT id INTO resto_manager1_id FROM users WHERE username = 'resto_manager1';
    SELECT id INTO resto_manager2_id FROM users WHERE username = 'resto_manager2';
    SELECT id INTO resto_emp1_id FROM users WHERE username = 'resto_emp1';
    SELECT id INTO resto_emp2_id FROM users WHERE username = 'resto_emp2';
    SELECT id INTO resto_emp3_id FROM users WHERE username = 'resto_emp3';
    SELECT id INTO spa_manager1_id FROM users WHERE username = 'spa_manager1';
    SELECT id INTO spa_emp1_id FROM users WHERE username = 'spa_emp1';
    SELECT id INTO spa_emp2_id FROM users WHERE username = 'spa_emp2';

    -- Products
    SELECT id INTO classic_burger_id FROM products WHERE sku = 'BURGER-CLASSIC';
    SELECT id INTO fries_id FROM products WHERE sku = 'SIDE-FRIES';
    SELECT id INTO soda_id FROM products WHERE sku = 'DRINK-SODA';
    SELECT id INTO pepperoni_id FROM products WHERE sku = 'PIZZA-PEPPERONI';
    SELECT id INTO steak_id FROM products WHERE sku = 'STEAK001';
    SELECT id INTO pasta_id FROM products WHERE sku = 'PASTA001';

    -- Services
    SELECT id INTO haircut_id FROM services WHERE name = 'Haircut' AND merchant_id = cps_beauty_id;
    SELECT id INTO massage_id FROM services WHERE name = 'Massage' AND merchant_id = cps_beauty_id;
    SELECT id INTO manicure_id FROM services WHERE name = 'Manicure' AND merchant_id = cps_beauty_id;
    SELECT id INTO swedish_massage_id FROM services WHERE name = 'Swedish Massage' AND merchant_id = spa_id;

    -- Tax rates
    SELECT id INTO cps_food_tax_id FROM tax_rates WHERE merchant_id = cps_food_id LIMIT 1;
    SELECT id INTO cps_beauty_tax_id FROM tax_rates WHERE merchant_id = cps_beauty_id LIMIT 1;
    SELECT id INTO resto_tax_id FROM tax_rates WHERE merchant_id = resto_id LIMIT 1;

    -- Orders (by creation order/merchant)
    SELECT id INTO order1_id FROM orders WHERE merchant_id = cps_food_id AND status = 'CLOSED' LIMIT 1;
    SELECT id INTO order2_id FROM orders WHERE merchant_id = cps_food_id AND status = 'OPEN' LIMIT 1;
    SELECT id INTO order3_id FROM orders WHERE merchant_id = resto_id AND status = 'CLOSED' LIMIT 1;

    -- ============================================================
    -- 1. ORDER LINES (for existing orders)
    -- ============================================================

    -- Order 1 (CPS Food - CLOSED/PAID): Classic Burger + Fries + Soda
    INSERT INTO order_lines (id, quantity, unit_price_cents, line_total_cents, order_id, product_id, tax_rate_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 2, 1099, 2198, order1_id, classic_burger_id, cps_food_tax_id, NOW() - INTERVAL '1 day', NOW(), 0),
        (gen_random_uuid(), 1, 499, 499, order1_id, fries_id, cps_food_tax_id, NOW() - INTERVAL '1 day', NOW(), 0),
        (gen_random_uuid(), 2, 299, 598, order1_id, soda_id, cps_food_tax_id, NOW() - INTERVAL '1 day', NOW(), 0);

    -- Order 2 (CPS Food - OPEN): Pepperoni Pizza
    INSERT INTO order_lines (id, quantity, unit_price_cents, line_total_cents, order_id, product_id, tax_rate_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 1, 1699, 1699, order2_id, pepperoni_id, cps_food_tax_id, NOW(), NOW(), 0);

    -- Order 3 (Restaurant Classic - CLOSED/PAID): Steak + Pasta
    INSERT INTO order_lines (id, quantity, unit_price_cents, line_total_cents, order_id, product_id, tax_rate_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 1, 2999, 2999, order3_id, steak_id, resto_tax_id, NOW() - INTERVAL '3 hours', NOW(), 0),
        (gen_random_uuid(), 1, 1699, 1699, order3_id, pasta_id, resto_tax_id, NOW() - INTERVAL '3 hours', NOW(), 0);

    -- ============================================================
    -- 2. ORDER PAYMENTS (for PAID orders)
    -- ============================================================

    -- Payment for Order 1 (CPS Food) - Cash payment
    -- Total: 2198 + 499 + 598 = 3295 cents ($32.95)
    INSERT INTO order_payments (id, amount_cents, payment_method, status, order_id, created_at, updated_at, version)
    VALUES (payment1_id, 3295, 'CASH', 'CAPTURED', order1_id, NOW() - INTERVAL '1 day', NOW(), 0);

    -- Payment for Order 3 (Restaurant Classic) - Card payment
    -- Total: 2999 + 1699 = 4698 cents ($46.98)
    INSERT INTO order_payments (id, amount_cents, payment_method, status, gateway_ref_id, order_id, created_at, updated_at, version)
    VALUES (payment2_id, 4698, 'CARD', 'CAPTURED', 'pi_demo_' || substr(md5(random()::text), 1, 16), order3_id, NOW() - INTERVAL '2 hours', NOW(), 0);

    -- ============================================================
    -- 3. RESERVATIONS (Beauty/Spa)
    -- ============================================================

    -- Reservation 1: Haircut at CPS Beauty (COMPLETED)
    INSERT INTO reservations (id, status, start_time, end_time, customer_contact, employee_id, service_id, merchant_id, created_at, updated_at, version)
    VALUES (
        reservation1_id,
        'COMPLETED',
        NOW() - INTERVAL '2 days' + INTERVAL '10 hours',
        NOW() - INTERVAL '2 days' + INTERVAL '10 hours 30 minutes',
        '{"name": "John Doe", "phone": "+1-555-0101", "email": "john@example.com"}'::jsonb,
        stylist_id,
        haircut_id,
        cps_beauty_id,
        NOW() - INTERVAL '3 days',
        NOW() - INTERVAL '2 days',
        0
    );

    -- Reservation 2: Massage at CPS Beauty (BOOKED - upcoming)
    INSERT INTO reservations (id, status, start_time, end_time, customer_contact, employee_id, service_id, merchant_id, created_at, updated_at, version)
    VALUES (
        reservation2_id,
        'BOOKED',
        NOW() + INTERVAL '1 day' + INTERVAL '14 hours',
        NOW() + INTERVAL '1 day' + INTERVAL '15 hours',
        '{"name": "Jane Smith", "phone": "+1-555-0202"}'::jsonb,
        stylist_id,
        massage_id,
        cps_beauty_id,
        NOW() - INTERVAL '1 hour',
        NOW(),
        0
    );

    -- Reservation 3: Swedish Massage at Spa Classic (IN_PROGRESS)
    INSERT INTO reservations (id, status, start_time, end_time, customer_contact, employee_id, service_id, merchant_id, created_at, updated_at, version)
    VALUES (
        reservation3_id,
        'IN_PROGRESS',
        NOW() - INTERVAL '30 minutes',
        NOW() + INTERVAL '30 minutes',
        '{"name": "Bob Wilson", "phone": "+1-555-0303", "notes": "First-time customer"}'::jsonb,
        spa_emp1_id,
        swedish_massage_id,
        spa_id,
        NOW() - INTERVAL '2 days',
        NOW(),
        0
    );

    -- ============================================================
    -- 4. REFUNDS
    -- ============================================================

    -- Partial refund on Order 3 payment (returned the pasta)
    INSERT INTO refunds (id, amount_cents, reason, order_id, order_payment_id, created_at, updated_at, version)
    VALUES (
        refund1_id,
        1699,
        'Customer changed their mind about the pasta',
        order3_id,
        payment2_id,
        NOW() - INTERVAL '1 hour',
        NOW(),
        0
    );

    -- ============================================================
    -- 5. EMPLOYEE-MANAGER RELATIONSHIPS
    -- ============================================================

    -- CPS Food: food_manager supervises employee
    INSERT INTO employee_managers (employee_id, manager_id, created_at)
    VALUES (employee_id, food_manager_id, NOW());

    -- CPS Beauty: beauty_manager supervises stylist
    INSERT INTO employee_managers (employee_id, manager_id, created_at)
    VALUES (stylist_id, beauty_manager_id, NOW());

    -- Restaurant Classic: resto_manager1 supervises resto_emp1 and resto_emp2
    INSERT INTO employee_managers (employee_id, manager_id, created_at)
    VALUES
        (resto_emp1_id, resto_manager1_id, NOW()),
        (resto_emp2_id, resto_manager1_id, NOW());

    -- Restaurant Classic: resto_manager2 supervises resto_emp3
    INSERT INTO employee_managers (employee_id, manager_id, created_at)
    VALUES (resto_emp3_id, resto_manager2_id, NOW());

    -- Spa Classic: spa_manager1 supervises spa_emp1 and spa_emp2
    INSERT INTO employee_managers (employee_id, manager_id, created_at)
    VALUES
        (spa_emp1_id, spa_manager1_id, NOW()),
        (spa_emp2_id, spa_manager1_id, NOW());

    -- ============================================================
    -- 6. ACTION LOGS (Sample audit entries)
    -- ============================================================

    -- Order created log
    INSERT INTO action_logs (action_type, actor_user_id, target_type, target_id, data_before, data_after, created_at)
    VALUES (
        'order.created',
        employee_id,
        'Order',
        order1_id,
        NULL,
        jsonb_build_object(
            'orderId', order1_id::text,
            'merchantId', cps_food_id::text,
            'status', 'OPEN',
            'paymentStatus', 'UNPAID',
            'lineCount', 0
        ),
        NOW() - INTERVAL '1 day'
    );

    -- Order line added log
    INSERT INTO action_logs (action_type, actor_user_id, target_type, target_id, data_before, data_after, created_at)
    VALUES (
        'order.line_added',
        employee_id,
        'Order',
        order1_id,
        jsonb_build_object('lineCount', 0),
        jsonb_build_object('lineCount', 3, 'productName', 'Classic Burger', 'quantity', 2),
        NOW() - INTERVAL '1 day' + INTERVAL '5 minutes'
    );

    -- Payment captured log
    INSERT INTO action_logs (action_type, actor_user_id, target_type, target_id, data_before, data_after, created_at)
    VALUES (
        'payment.captured',
        employee_id,
        'OrderPayment',
        payment1_id,
        NULL,
        jsonb_build_object(
            'paymentId', payment1_id::text,
            'orderId', order1_id::text,
            'paymentMethod', 'CASH',
            'amountCents', 3295,
            'status', 'CAPTURED'
        ),
        NOW() - INTERVAL '1 day' + INTERVAL '10 minutes'
    );

    -- Order status updated (closed) log
    INSERT INTO action_logs (action_type, actor_user_id, target_type, target_id, data_before, data_after, created_at)
    VALUES (
        'order.status_updated',
        employee_id,
        'Order',
        order1_id,
        jsonb_build_object('status', 'OPEN', 'paymentStatus', 'UNPAID'),
        jsonb_build_object('status', 'CLOSED', 'paymentStatus', 'PAID'),
        NOW() - INTERVAL '1 day' + INTERVAL '10 minutes'
    );

    -- Reservation created log
    INSERT INTO action_logs (action_type, actor_user_id, target_type, target_id, data_before, data_after, created_at)
    VALUES (
        'reservation.created',
        stylist_id,
        'Reservation',
        reservation1_id,
        NULL,
        jsonb_build_object(
            'reservationId', reservation1_id::text,
            'merchantId', cps_beauty_id::text,
            'status', 'BOOKED',
            'serviceName', 'Haircut',
            'customerName', 'John Doe'
        ),
        NOW() - INTERVAL '3 days'
    );

    -- Reservation completed log
    INSERT INTO action_logs (action_type, actor_user_id, target_type, target_id, data_before, data_after, created_at)
    VALUES (
        'reservation.status_updated',
        stylist_id,
        'Reservation',
        reservation1_id,
        jsonb_build_object('status', 'BOOKED'),
        jsonb_build_object('status', 'COMPLETED'),
        NOW() - INTERVAL '2 days' + INTERVAL '10 hours 30 minutes'
    );

    -- Refund created log
    INSERT INTO action_logs (action_type, actor_user_id, target_type, target_id, data_before, data_after, created_at)
    VALUES (
        'refund.created',
        resto_manager1_id,
        'Refund',
        refund1_id,
        NULL,
        jsonb_build_object(
            'refundId', refund1_id::text,
            'orderId', order3_id::text,
            'amountCents', 1699,
            'reason', 'Customer changed their mind about the pasta'
        ),
        NOW() - INTERVAL '1 hour'
    );

    -- User manager assigned log
    INSERT INTO action_logs (action_type, actor_user_id, target_type, target_id, data_before, data_after, created_at)
    VALUES (
        'manager.assigned',
        NULL, -- System action during seed
        'EmployeeManager',
        employee_id,
        NULL,
        jsonb_build_object(
            'employeeId', employee_id::text,
            'employeeName', 'Food Employee',
            'managerId', food_manager_id::text,
            'managerName', 'Food Manager'
        ),
        NOW()
    );

END $$;

-- ============================================================
-- 7. DROP UNUSED TABLES
-- ============================================================

-- Note: Keeping product_variations table as the OrderLine entity references it.
-- The table is empty but needed for Hibernate schema validation.

-- Drop manager_admins constraints
ALTER TABLE "public"."manager_admins" DROP CONSTRAINT IF EXISTS "manager_admins_admin_id_fkey";
ALTER TABLE "public"."manager_admins" DROP CONSTRAINT IF EXISTS "manager_admins_manager_id_fkey";

-- Drop manager_admins indexes
DROP INDEX IF EXISTS "public"."idx_manager_admins_admin_id";
DROP INDEX IF EXISTS "public"."idx_manager_admins_manager_id";

-- Drop manager_admins table (unused - no entity references it)
DROP TABLE IF EXISTS "public"."manager_admins";

-- ============================================================
-- SUMMARY
-- ============================================================
--
-- Added:
--   - Order Lines: 6 records (3 orders now have line items)
--   - Order Payments: 2 records (for PAID orders)
--   - Reservations: 3 records (1 completed, 1 booked, 1 in-progress)
--   - Refunds: 1 record (partial refund)
--   - Employee-Manager: 7 relationships
--   - Action Logs: 8 sample audit entries
--
-- Dropped:
--   - manager_admins table (unused - no entity reference)
--
-- Kept (empty but referenced by entities):
--   - product_variations table (referenced by OrderLine entity)
--
