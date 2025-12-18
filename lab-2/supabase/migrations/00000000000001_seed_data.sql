-- Seed data for CPS POS System
-- All passwords: 123
--
-- Two Merchants:
--   CPS Food (FREE plan) - demonstrates feature gating (no inventory, no SMS)
--   CPS Beauty (PRO plan) - full features
--
-- Both merchants have products AND services with parent-child hierarchy

DO $$
DECLARE
    password_hash TEXT := '$2b$10$zq.IQX2RJsDO3R9p54ls7uFAoZY0XxMYtit3KPv057jdfIpf3aueK';

    -- Merchant IDs
    cps_food_id UUID := gen_random_uuid();
    cps_beauty_id UUID := gen_random_uuid();

    -- User IDs - CPS Food
    root_id UUID := gen_random_uuid();
    food_admin_id UUID := gen_random_uuid();
    food_manager_id UUID := gen_random_uuid();
    food_emp1_id UUID := gen_random_uuid();
    food_emp2_id UUID := gen_random_uuid();

    -- User IDs - CPS Beauty
    beauty_admin_id UUID := gen_random_uuid();
    beauty_manager1_id UUID := gen_random_uuid();
    beauty_manager2_id UUID := gen_random_uuid();
    beauty_emp1_id UUID := gen_random_uuid();
    beauty_emp2_id UUID := gen_random_uuid();
    beauty_emp3_id UUID := gen_random_uuid();

    -- User IDs - Multi-merchant
    both_admin_id UUID := gen_random_uuid();

    -- CPS Food Product IDs (Parents)
    pizza_parent_id UUID := gen_random_uuid();
    burger_parent_id UUID := gen_random_uuid();
    coffee_parent_id UUID := gen_random_uuid();

    -- CPS Food Product IDs (Children)
    pizza_marg_id UUID := gen_random_uuid();
    pizza_marg_choc_id UUID := gen_random_uuid();
    pizza_marg_xl_id UUID := gen_random_uuid();
    pizza_marg_choc_xl_id UUID := gen_random_uuid();
    burger_classic_id UUID := gen_random_uuid();
    burger_double_id UUID := gen_random_uuid();
    burger_cheese_id UUID := gen_random_uuid();
    coffee_latte_id UUID := gen_random_uuid();
    coffee_cap_id UUID := gen_random_uuid();
    coffee_esp_id UUID := gen_random_uuid();

    -- CPS Food Service IDs
    catering_parent_id UUID := gen_random_uuid();
    catering_small_id UUID := gen_random_uuid();
    catering_medium_id UUID := gen_random_uuid();
    catering_large_id UUID := gen_random_uuid();

    -- CPS Beauty Service IDs (Parents)
    hair_color_parent_id UUID := gen_random_uuid();
    haircut_parent_id UUID := gen_random_uuid();
    massage_parent_id UUID := gen_random_uuid();

    -- CPS Beauty Service IDs (Children)
    hair_color_red_id UUID := gen_random_uuid();
    hair_color_blue_id UUID := gen_random_uuid();
    hair_color_blonde_id UUID := gen_random_uuid();
    hair_color_custom_id UUID := gen_random_uuid();
    haircut_basic_id UUID := gen_random_uuid();
    haircut_style_id UUID := gen_random_uuid();
    haircut_premium_id UUID := gen_random_uuid();
    massage_swedish_id UUID := gen_random_uuid();
    massage_deep_id UUID := gen_random_uuid();
    massage_hotstone_id UUID := gen_random_uuid();

    -- CPS Beauty Product IDs (Parents)
    shampoo_parent_id UUID := gen_random_uuid();
    gel_parent_id UUID := gen_random_uuid();

    -- CPS Beauty Product IDs (Children)
    shampoo_normal_id UUID := gen_random_uuid();
    shampoo_dry_id UUID := gen_random_uuid();
    shampoo_oily_id UUID := gen_random_uuid();
    gel_strong_id UUID := gen_random_uuid();
    gel_light_id UUID := gen_random_uuid();

    -- Tax IDs
    vat_tax_id UUID := gen_random_uuid();
    alcohol_tax_id UUID := gen_random_uuid();
    service_tax_id UUID := gen_random_uuid();

    -- Fee IDs
    delivery_fee_id UUID := gen_random_uuid();
    packaging_fee_id UUID := gen_random_uuid();
    service_charge_id UUID := gen_random_uuid();
    late_cancel_fee_id UUID := gen_random_uuid();

    -- Discount IDs
    welcome10_id UUID := gen_random_uuid();
    gift20_id UUID := gen_random_uuid();
    spaday15_id UUID := gen_random_uuid();
    newclient_id UUID := gen_random_uuid();
    gift50_id UUID := gen_random_uuid();
    color10_id UUID := gen_random_uuid();

    -- Order IDs
    food_order1_id UUID := gen_random_uuid();
    food_order2_id UUID := gen_random_uuid();
    beauty_order1_id UUID := gen_random_uuid();
    -- Additional comprehensive test orders
    food_order3_id UUID := gen_random_uuid();  -- with taxes and fees
    food_order4_id UUID := gen_random_uuid();  -- CANCELLED
    beauty_order2_id UUID := gen_random_uuid(); -- service order with tax
    beauty_order3_id UUID := gen_random_uuid(); -- REFUNDED
    beauty_order4_id UUID := gen_random_uuid(); -- with tip and fees

    -- Reservation IDs
    reservation1_id UUID := gen_random_uuid();
    reservation2_id UUID := gen_random_uuid();

BEGIN
    -- ============================================================
    -- MERCHANTS (2 total)
    -- ============================================================

    INSERT INTO merchants (id, name, phone, email, plan, created_at, updated_at, version)
    VALUES
        (cps_food_id, 'CPS Food', '+1-555-1001', 'food@cps.test', 'BASIC', NOW(), NOW(), 0),
        (cps_beauty_id, 'CPS Beauty', '+1-555-1002', 'beauty@cps.test', 'PRO', NOW(), NOW(), 0);

    -- ============================================================
    -- USERS (12 total)
    -- ============================================================

    -- Root (Super Admin) - username='root' triggers super admin privileges
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (root_id, 'root@cps.test', 'root', 'Super Administrator', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);
    INSERT INTO admins (id, created_at, updated_at) VALUES (root_id, NOW(), NOW());

    -- CPS Food Admin
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (food_admin_id, 'food_admin@cps.test', 'food_admin', 'Food Admin', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);
    INSERT INTO admins (id, created_at, updated_at) VALUES (food_admin_id, NOW(), NOW());

    -- CPS Food Manager
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (food_manager_id, 'food_manager@cps.test', 'food_manager', 'Food Manager', password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);
    INSERT INTO managers (id, merchant_id, created_at, updated_at) VALUES (food_manager_id, cps_food_id, NOW(), NOW());

    -- CPS Food Employees
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (food_emp1_id, 'food_emp1@cps.test', 'food_emp1', 'Food Employee 1', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0),
        (food_emp2_id, 'food_emp2@cps.test', 'food_emp2', 'Food Employee 2', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);
    INSERT INTO employees (id, merchant_id, service_role, status, created_at, updated_at) VALUES
        (food_emp1_id, cps_food_id, 'FOOD_SERVICE', 'ACTIVE', NOW(), NOW()),
        (food_emp2_id, cps_food_id, 'FOOD_SERVICE', 'ACTIVE', NOW(), NOW());

    -- CPS Beauty Admin
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (beauty_admin_id, 'beauty_admin@cps.test', 'beauty_admin', 'Beauty Admin', password_hash, 'ADMIN', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0);
    INSERT INTO admins (id, created_at, updated_at) VALUES (beauty_admin_id, NOW(), NOW());

    -- CPS Beauty Managers (2)
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (beauty_manager1_id, 'beauty_manager1@cps.test', 'beauty_manager1', 'Beauty Manager 1', password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0),
        (beauty_manager2_id, 'beauty_manager2@cps.test', 'beauty_manager2', 'Beauty Manager 2', password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0);
    INSERT INTO managers (id, merchant_id, created_at, updated_at) VALUES
        (beauty_manager1_id, cps_beauty_id, NOW(), NOW()),
        (beauty_manager2_id, cps_beauty_id, NOW(), NOW());

    -- CPS Beauty Employees (3)
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (beauty_emp1_id, 'beauty_emp1@cps.test', 'beauty_emp1', 'Stylist Emma', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0),
        (beauty_emp2_id, 'beauty_emp2@cps.test', 'beauty_emp2', 'Stylist Sofia', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0),
        (beauty_emp3_id, 'beauty_emp3@cps.test', 'beauty_emp3', 'Therapist Max', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0);
    INSERT INTO employees (id, merchant_id, service_role, status, created_at, updated_at) VALUES
        (beauty_emp1_id, cps_beauty_id, 'BEAUTY_SPA', 'ACTIVE', NOW(), NOW()),
        (beauty_emp2_id, cps_beauty_id, 'BEAUTY_SPA', 'ACTIVE', NOW(), NOW()),
        (beauty_emp3_id, cps_beauty_id, 'BEAUTY_SPA', 'ACTIVE', NOW(), NOW());

    -- Multi-Merchant Admin (can see both)
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (both_admin_id, 'both_admin@cps.test', 'both_admin', 'Multi-Merchant Admin', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);
    INSERT INTO admins (id, created_at, updated_at) VALUES (both_admin_id, NOW(), NOW());

    -- ============================================================
    -- ADMIN MERCHANT VISIBILITY
    -- ============================================================

    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES
        (food_admin_id, cps_food_id),
        (beauty_admin_id, cps_beauty_id),
        (both_admin_id, cps_food_id),
        (both_admin_id, cps_beauty_id);
    -- Note: root sees all merchants via hardcoded check (username='root')

    -- ============================================================
    -- EMPLOYEE-MANAGER HIERARCHY
    -- ============================================================

    INSERT INTO employee_managers (employee_id, manager_id, created_at) VALUES
        -- CPS Food: both employees report to food_manager
        (food_emp1_id, food_manager_id, NOW()),
        (food_emp2_id, food_manager_id, NOW()),
        -- CPS Beauty: emp1 & emp2 report to manager1, emp3 reports to manager2
        (beauty_emp1_id, beauty_manager1_id, NOW()),
        (beauty_emp2_id, beauty_manager1_id, NOW()),
        (beauty_emp3_id, beauty_manager2_id, NOW());

    -- ============================================================
    -- TAXES
    -- ============================================================

    INSERT INTO taxes (id, name, type, value, merchant_id, is_active, created_at, updated_at, version)
    VALUES
        -- CPS Food (FREE)
        (vat_tax_id, 'VAT', 'PERCENTAGE', 21, cps_food_id, true, NOW(), NOW(), 0),
        (alcohol_tax_id, 'Alcohol Tax', 'FLAT', 50, cps_food_id, true, NOW(), NOW(), 0),
        -- CPS Beauty (PRO)
        (service_tax_id, 'Service Tax', 'PERCENTAGE', 9, cps_beauty_id, true, NOW(), NOW(), 0);

    -- ============================================================
    -- FEES
    -- ============================================================

    INSERT INTO fees (id, name, value, merchant_id, is_active, created_at, updated_at, version)
    VALUES
        -- CPS Food fees
        (delivery_fee_id, 'Delivery Fee', 500, cps_food_id, true, NOW(), NOW(), 0),
        (packaging_fee_id, 'Packaging Fee', 150, cps_food_id, true, NOW(), NOW(), 0),
        -- CPS Beauty fees
        (service_charge_id, 'Service Charge', 300, cps_beauty_id, true, NOW(), NOW(), 0),
        (late_cancel_fee_id, 'Late Cancellation Fee', 1000, cps_beauty_id, true, NOW(), NOW(), 0);

    -- ============================================================
    -- CPS FOOD - PRODUCTS (Parent-Child Hierarchy)
    -- ============================================================

    -- Pizza Parent
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES (pizza_parent_id, 'Pizza Margherita', 'Classic Italian pizza with tomato and mozzarella', 10.00, 'PIZZA-MARG', cps_food_id, NULL, NOW(), NOW(), 0);

    -- Pizza Children
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (pizza_marg_choc_id, 'Pizza Margherita Chocolate', 'Dessert pizza with chocolate drizzle', 12.00, 'PIZZA-MARG-CHOC', cps_food_id, pizza_parent_id, NOW(), NOW(), 0),
        (pizza_marg_xl_id, 'Pizza Margherita XL', 'Extra large Margherita pizza', 15.00, 'PIZZA-MARG-XL', cps_food_id, pizza_parent_id, NOW(), NOW(), 0),
        (pizza_marg_choc_xl_id, 'Pizza Margherita Chocolate XL', 'Extra large chocolate Margherita', 18.00, 'PIZZA-MARG-CHOC-XL', cps_food_id, pizza_parent_id, NOW(), NOW(), 0);

    -- Burger Parent
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES (burger_parent_id, 'Classic Burger', 'Beef burger with lettuce and tomato', 8.00, 'BURG-CLASSIC', cps_food_id, NULL, NOW(), NOW(), 0);

    -- Burger Children
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (burger_double_id, 'Classic Burger Double', 'Double patty burger', 12.00, 'BURG-CLASSIC-DBL', cps_food_id, burger_parent_id, NOW(), NOW(), 0),
        (burger_cheese_id, 'Classic Burger Cheese', 'Burger with melted cheese', 9.50, 'BURG-CLASSIC-CHZ', cps_food_id, burger_parent_id, NOW(), NOW(), 0);

    -- Coffee Parent
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES (coffee_parent_id, 'Coffee', 'Freshly brewed coffee', 2.50, 'DRINK-COFFEE', cps_food_id, NULL, NOW(), NOW(), 0);

    -- Coffee Children
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (coffee_latte_id, 'Coffee Latte', 'Espresso with steamed milk', 3.50, 'DRINK-COFFEE-LATTE', cps_food_id, coffee_parent_id, NOW(), NOW(), 0),
        (coffee_cap_id, 'Coffee Cappuccino', 'Espresso with foamed milk', 3.50, 'DRINK-COFFEE-CAP', cps_food_id, coffee_parent_id, NOW(), NOW(), 0),
        (coffee_esp_id, 'Coffee Espresso', 'Double shot espresso', 2.00, 'DRINK-COFFEE-ESP', cps_food_id, coffee_parent_id, NOW(), NOW(), 0);

    -- ============================================================
    -- CPS FOOD - SERVICES (Catering)
    -- ============================================================

    -- Catering Parent
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES (catering_parent_id, 'Catering Service', 'Professional catering for events', 100.00, 120, false, cps_food_id, NULL, NOW(), NOW(), 0);

    -- Catering Children
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (catering_small_id, 'Catering - Small Event', 'Catering for up to 20 guests', 100.00, 120, false, cps_food_id, catering_parent_id, NOW(), NOW(), 0),
        (catering_medium_id, 'Catering - Medium Event', 'Catering for up to 50 guests', 250.00, 180, false, cps_food_id, catering_parent_id, NOW(), NOW(), 0),
        (catering_large_id, 'Catering - Large Event', 'Catering for up to 100 guests', 500.00, 240, false, cps_food_id, catering_parent_id, NOW(), NOW(), 0);

    -- ============================================================
    -- CPS BEAUTY - SERVICES (Parent-Child Hierarchy)
    -- ============================================================

    -- Hair Coloring Parent
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES (hair_color_parent_id, 'Hair Coloring', 'Professional hair coloring service', 50.00, 60, false, cps_beauty_id, NULL, NOW(), NOW(), 0);

    -- Hair Coloring Children
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (hair_color_red_id, 'Hair Coloring - Red', 'Vibrant red hair coloring', 50.00, 60, false, cps_beauty_id, hair_color_parent_id, NOW(), NOW(), 0),
        (hair_color_blue_id, 'Hair Coloring - Blue', 'Bold blue hair coloring', 55.00, 65, false, cps_beauty_id, hair_color_parent_id, NOW(), NOW(), 0),
        (hair_color_blonde_id, 'Hair Coloring - Blonde', 'Natural blonde highlights', 60.00, 70, false, cps_beauty_id, hair_color_parent_id, NOW(), NOW(), 0),
        (hair_color_custom_id, 'Hair Coloring - Custom', 'Custom color mix', 75.00, 90, false, cps_beauty_id, hair_color_parent_id, NOW(), NOW(), 0);

    -- Haircut Parent
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES (haircut_parent_id, 'Haircut', 'Professional haircut service', 25.00, 30, false, cps_beauty_id, NULL, NOW(), NOW(), 0);

    -- Haircut Children
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (haircut_basic_id, 'Haircut - Basic', 'Simple trim and shape', 25.00, 30, false, cps_beauty_id, haircut_parent_id, NOW(), NOW(), 0),
        (haircut_style_id, 'Haircut - Style', 'Cut with styling', 35.00, 45, false, cps_beauty_id, haircut_parent_id, NOW(), NOW(), 0),
        (haircut_premium_id, 'Haircut - Premium', 'Premium cut with wash and style', 50.00, 60, false, cps_beauty_id, haircut_parent_id, NOW(), NOW(), 0);

    -- Massage Parent
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES (massage_parent_id, 'Massage', 'Relaxing body massage', 60.00, 60, false, cps_beauty_id, NULL, NOW(), NOW(), 0);

    -- Massage Children
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (massage_swedish_id, 'Massage - Swedish', 'Classic Swedish massage', 60.00, 60, false, cps_beauty_id, massage_parent_id, NOW(), NOW(), 0),
        (massage_deep_id, 'Massage - Deep Tissue', 'Therapeutic deep tissue massage', 80.00, 75, false, cps_beauty_id, massage_parent_id, NOW(), NOW(), 0),
        (massage_hotstone_id, 'Massage - Hot Stone', 'Relaxing hot stone massage', 90.00, 90, false, cps_beauty_id, massage_parent_id, NOW(), NOW(), 0);

    -- ============================================================
    -- CPS BEAUTY - PRODUCTS (Parent-Child Hierarchy)
    -- ============================================================

    -- Shampoo Parent
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES (shampoo_parent_id, 'Shampoo', 'Professional salon shampoo', 15.00, 'PROD-SHAMPOO', cps_beauty_id, NULL, NOW(), NOW(), 0);

    -- Shampoo Children
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (shampoo_normal_id, 'Shampoo - Normal Hair', 'For normal hair types', 15.00, 'PROD-SHAMPOO-NORM', cps_beauty_id, shampoo_parent_id, NOW(), NOW(), 0),
        (shampoo_dry_id, 'Shampoo - Dry Hair', 'Moisturizing formula', 18.00, 'PROD-SHAMPOO-DRY', cps_beauty_id, shampoo_parent_id, NOW(), NOW(), 0),
        (shampoo_oily_id, 'Shampoo - Oily Hair', 'Oil control formula', 18.00, 'PROD-SHAMPOO-OILY', cps_beauty_id, shampoo_parent_id, NOW(), NOW(), 0);

    -- Hair Gel Parent
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES (gel_parent_id, 'Hair Gel', 'Professional styling gel', 12.00, 'PROD-GEL', cps_beauty_id, NULL, NOW(), NOW(), 0);

    -- Hair Gel Children
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (gel_strong_id, 'Hair Gel - Strong', 'Extra strong hold', 12.00, 'PROD-GEL-STRONG', cps_beauty_id, gel_parent_id, NOW(), NOW(), 0),
        (gel_light_id, 'Hair Gel - Light', 'Light flexible hold', 10.00, 'PROD-GEL-LIGHT', cps_beauty_id, gel_parent_id, NOW(), NOW(), 0);

    -- ============================================================
    -- STOCK ITEMS (All products)
    -- ============================================================

    -- CPS Food Stock (50 each)
    INSERT INTO stock_items (id, product_id, merchant_id, quantity_on_hand, reserved_quantity, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), pizza_parent_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), pizza_marg_choc_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), pizza_marg_xl_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), pizza_marg_choc_xl_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), burger_parent_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), burger_double_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), burger_cheese_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), coffee_parent_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), coffee_latte_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), coffee_cap_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), coffee_esp_id, cps_food_id, 50, 0, NOW(), NOW(), 0);

    -- CPS Beauty Stock (30 each)
    INSERT INTO stock_items (id, product_id, merchant_id, quantity_on_hand, reserved_quantity, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), shampoo_parent_id, cps_beauty_id, 30, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), shampoo_normal_id, cps_beauty_id, 30, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), shampoo_dry_id, cps_beauty_id, 30, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), shampoo_oily_id, cps_beauty_id, 30, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), gel_parent_id, cps_beauty_id, 30, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), gel_strong_id, cps_beauty_id, 30, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), gel_light_id, cps_beauty_id, 30, 0, NOW(), NOW(), 0);

    -- ============================================================
    -- DISCOUNTS
    -- ============================================================

    INSERT INTO discounts (id, name, code, discount_type, discount_value, is_active, reusable, merchant_id, product_id, created_at, updated_at, version)
    VALUES
        -- CPS Food discounts
        (welcome10_id, 'Welcome 10% Off', 'WELCOME10', 'PERCENTAGE', 10, true, true, cps_food_id, NULL, NOW(), NOW(), 0),
        (gift20_id, 'Gift Card €20', 'GIFT20', 'FIXED_AMOUNT', 2000, true, false, cps_food_id, NULL, NOW(), NOW(), 0),
        -- CPS Beauty discounts
        (spaday15_id, 'Spa Day 15% Off', 'SPADAY15', 'PERCENTAGE', 15, true, true, cps_beauty_id, NULL, NOW(), NOW(), 0),
        (newclient_id, 'New Client €10 Off', 'NEWCLIENT', 'FIXED_AMOUNT', 1000, true, true, cps_beauty_id, NULL, NOW(), NOW(), 0),
        (gift50_id, 'Gift Card €50', 'GIFT50', 'FIXED_AMOUNT', 5000, true, false, cps_beauty_id, NULL, NOW(), NOW(), 0),
        (color10_id, 'Hair Coloring 10% Off', 'COLOR10', 'PERCENTAGE', 10, true, true, cps_beauty_id, NULL, NOW(), NOW(), 0);

    -- ============================================================
    -- SAMPLE ORDERS
    -- ============================================================

    -- CPS Food Order 1: OPEN (unpaid)
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, created_at, updated_at, version)
    VALUES (food_order1_id, 'OPEN', 'UNPAID', food_emp1_id, cps_food_id, NOW(), NOW(), 0);

    -- Order lines for Food Order 1
    INSERT INTO order_lines (id, order_id, product_id, quantity, unit_price_cents, line_total_cents, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), food_order1_id, pizza_parent_id, 2, 1000, 2000, NOW(), NOW(), 0),
        (gen_random_uuid(), food_order1_id, coffee_latte_id, 1, 350, 350, NOW(), NOW(), 0);

    -- CPS Food Order 2: CLOSED (paid with cash)
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, closed_at, created_at, updated_at, version)
    VALUES (food_order2_id, 'CLOSED', 'PAID', food_emp2_id, cps_food_id, NOW() - INTERVAL '1 hour', NOW() - INTERVAL '2 hours', NOW(), 0);

    -- Order lines for Food Order 2
    INSERT INTO order_lines (id, order_id, product_id, quantity, unit_price_cents, line_total_cents, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), food_order2_id, burger_cheese_id, 1, 950, 950, NOW(), NOW(), 0),
        (gen_random_uuid(), food_order2_id, coffee_esp_id, 2, 200, 400, NOW(), NOW(), 0);

    -- Payment for Food Order 2
    INSERT INTO order_payments (id, order_id, amount_cents, payment_method, status, created_at, updated_at)
    VALUES (gen_random_uuid(), food_order2_id, 1350, 'CASH', 'CAPTURED', NOW() - INTERVAL '1 hour', NOW());

    -- CPS Beauty Order 1: CLOSED (paid with discount)
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, discount_id, closed_at, created_at, updated_at, version)
    VALUES (beauty_order1_id, 'CLOSED', 'PAID', beauty_emp1_id, cps_beauty_id, spaday15_id, NOW() - INTERVAL '30 minutes', NOW() - INTERVAL '1 hour', NOW(), 0);

    -- Order lines for Beauty Order 1 (products)
    INSERT INTO order_lines (id, order_id, product_id, quantity, unit_price_cents, line_total_cents, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), beauty_order1_id, shampoo_normal_id, 1, 1500, 1500, NOW(), NOW(), 0),
        (gen_random_uuid(), beauty_order1_id, gel_strong_id, 1, 1200, 1200, NOW(), NOW(), 0);

    -- Payment for Beauty Order 1 (15% discount applied: 2700 - 405 = 2295 cents)
    INSERT INTO order_payments (id, order_id, amount_cents, payment_method, status, gateway_ref_id, created_at, updated_at)
    VALUES (gen_random_uuid(), beauty_order1_id, 2295, 'CARD', 'CAPTURED', 'pi_mock_12345', NOW() - INTERVAL '30 minutes', NOW());

    -- ============================================================
    -- COMPREHENSIVE TEST ORDERS
    -- ============================================================

    -- Food Order 3: CLOSED with taxes and fees (full breakdown)
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, subtotal_cents, tax_cents, fee_cents, tip_cents, discount_cents, total_cents, closed_at, created_at, updated_at, version)
    VALUES (food_order3_id, 'CLOSED', 'PAID', food_emp1_id, cps_food_id, 2350, 494, 650, 200, 0, 3694, NOW() - INTERVAL '3 hours', NOW() - INTERVAL '4 hours', NOW(), 0);

    -- Order lines for Food Order 3 (pizza + double burger + espresso)
    INSERT INTO order_lines (id, order_id, product_id, quantity, unit_price_cents, line_total_cents, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), food_order3_id, pizza_parent_id, 1, 1000, 1000, NOW(), NOW(), 0),
        (gen_random_uuid(), food_order3_id, burger_double_id, 1, 1200, 1200, NOW(), NOW(), 0),
        (gen_random_uuid(), food_order3_id, coffee_esp_id, 1, 150, 150, NOW(), NOW(), 0);

    -- Order taxes for Food Order 3 (VAT 21% on subtotal 2350 = 494 cents)
    INSERT INTO order_taxes (id, order_id, tax_id, applied_type, applied_value, tax_amount_cents, created_at)
    VALUES (gen_random_uuid(), food_order3_id, vat_tax_id, 'PERCENTAGE', 21, 494, NOW());

    -- Order fees for Food Order 3 (delivery + packaging)
    INSERT INTO order_fees (id, order_id, fee_id, applied_value, fee_amount_cents, created_at)
    VALUES
        (gen_random_uuid(), food_order3_id, delivery_fee_id, 500, 500, NOW()),
        (gen_random_uuid(), food_order3_id, packaging_fee_id, 150, 150, NOW());

    -- Payment for Food Order 3
    INSERT INTO order_payments (id, order_id, amount_cents, payment_method, status, created_at, updated_at)
    VALUES (gen_random_uuid(), food_order3_id, 3694, 'CARD', 'CAPTURED', NOW() - INTERVAL '3 hours', NOW());

    -- Food Order 4: CANCELLED (order was cancelled before payment)
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, subtotal_cents, tax_cents, fee_cents, tip_cents, discount_cents, total_cents, closed_at, created_at, updated_at, version)
    VALUES (food_order4_id, 'CANCELLED', 'UNPAID', food_emp2_id, cps_food_id, 800, 0, 0, 0, 0, 800, NOW() - INTERVAL '5 hours', NOW() - INTERVAL '6 hours', NOW(), 0);

    -- Order lines for Food Order 4
    INSERT INTO order_lines (id, order_id, product_id, quantity, unit_price_cents, line_total_cents, created_at, updated_at, version)
    VALUES (gen_random_uuid(), food_order4_id, burger_parent_id, 1, 800, 800, NOW(), NOW(), 0);

    -- Beauty Order 2: CLOSED service order with service tax
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, subtotal_cents, tax_cents, fee_cents, tip_cents, discount_cents, total_cents, closed_at, created_at, updated_at, version)
    VALUES (beauty_order2_id, 'CLOSED', 'PAID', beauty_emp1_id, cps_beauty_id, 5000, 450, 0, 500, 0, 5950, NOW() - INTERVAL '2 hours', NOW() - INTERVAL '3 hours', NOW(), 0);

    -- Order lines for Beauty Order 2 (haircut service)
    INSERT INTO order_lines (id, order_id, service_id, employee_id, quantity, unit_price_cents, line_total_cents, created_at, updated_at, version)
    VALUES (gen_random_uuid(), beauty_order2_id, haircut_premium_id, beauty_emp1_id, 1, 5000, 5000, NOW(), NOW(), 0);

    -- Order taxes for Beauty Order 2 (Service Tax 9% on 5000 = 450 cents)
    INSERT INTO order_taxes (id, order_id, tax_id, applied_type, applied_value, tax_amount_cents, created_at)
    VALUES (gen_random_uuid(), beauty_order2_id, service_tax_id, 'PERCENTAGE', 9, 450, NOW());

    -- Payment for Beauty Order 2
    INSERT INTO order_payments (id, order_id, amount_cents, payment_method, status, gateway_ref_id, created_at, updated_at)
    VALUES (gen_random_uuid(), beauty_order2_id, 5950, 'CARD', 'CAPTURED', 'pi_mock_beauty2', NOW() - INTERVAL '2 hours', NOW());

    -- Beauty Order 3: REFUNDED (was closed, then refunded)
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, subtotal_cents, tax_cents, fee_cents, tip_cents, discount_cents, total_cents, closed_at, created_at, updated_at, version)
    VALUES (beauty_order3_id, 'REFUNDED', 'PAID', beauty_emp2_id, cps_beauty_id, 6000, 540, 0, 0, 0, 6540, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day' - INTERVAL '1 hour', NOW(), 0);

    -- Order lines for Beauty Order 3 (massage service)
    INSERT INTO order_lines (id, order_id, service_id, employee_id, quantity, unit_price_cents, line_total_cents, created_at, updated_at, version)
    VALUES (gen_random_uuid(), beauty_order3_id, massage_swedish_id, beauty_emp2_id, 1, 6000, 6000, NOW(), NOW(), 0);

    -- Order taxes for Beauty Order 3
    INSERT INTO order_taxes (id, order_id, tax_id, applied_type, applied_value, tax_amount_cents, created_at)
    VALUES (gen_random_uuid(), beauty_order3_id, service_tax_id, 'PERCENTAGE', 9, 540, NOW());

    -- Original payment for Beauty Order 3
    INSERT INTO order_payments (id, order_id, amount_cents, payment_method, status, gateway_ref_id, created_at, updated_at)
    VALUES (gen_random_uuid(), beauty_order3_id, 6540, 'CARD', 'CAPTURED', 'pi_mock_beauty3', NOW() - INTERVAL '1 day', NOW());

    -- Beauty Order 4: CLOSED with tip, fee, and discount
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, discount_id, subtotal_cents, tax_cents, fee_cents, tip_cents, discount_cents, total_cents, closed_at, created_at, updated_at, version)
    VALUES (beauty_order4_id, 'CLOSED', 'PAID', beauty_emp3_id, cps_beauty_id, spaday15_id, 8000, 612, 300, 1000, 1200, 8712, NOW() - INTERVAL '6 hours', NOW() - INTERVAL '7 hours', NOW(), 0);

    -- Order lines for Beauty Order 4 (deep tissue massage)
    INSERT INTO order_lines (id, order_id, service_id, employee_id, quantity, unit_price_cents, line_total_cents, created_at, updated_at, version)
    VALUES (gen_random_uuid(), beauty_order4_id, massage_deep_id, beauty_emp3_id, 1, 8000, 8000, NOW(), NOW(), 0);

    -- Order taxes for Beauty Order 4 (9% on 8000-1200=6800 = 612 cents)
    INSERT INTO order_taxes (id, order_id, tax_id, applied_type, applied_value, tax_amount_cents, created_at)
    VALUES (gen_random_uuid(), beauty_order4_id, service_tax_id, 'PERCENTAGE', 9, 612, NOW());

    -- Order fees for Beauty Order 4 (service charge)
    INSERT INTO order_fees (id, order_id, fee_id, applied_value, fee_amount_cents, created_at)
    VALUES (gen_random_uuid(), beauty_order4_id, service_charge_id, 300, 300, NOW());

    -- Payment for Beauty Order 4
    INSERT INTO order_payments (id, order_id, amount_cents, payment_method, status, gateway_ref_id, created_at, updated_at)
    VALUES (gen_random_uuid(), beauty_order4_id, 8712, 'CARD', 'CAPTURED', 'pi_mock_beauty4', NOW() - INTERVAL '6 hours', NOW());

    -- ============================================================
    -- SAMPLE RESERVATIONS (CPS Beauty only - PRO feature)
    -- ============================================================

    -- Reservation 1: BOOKED (upcoming - tomorrow)
    INSERT INTO reservations (id, service_id, employee_id, merchant_id, start_time, end_time, status, customer_contact, created_at, updated_at, version)
    VALUES (
        reservation1_id,
        hair_color_red_id,
        beauty_emp1_id,
        cps_beauty_id,
        NOW() + INTERVAL '1 day' + INTERVAL '10 hours',
        NOW() + INTERVAL '1 day' + INTERVAL '11 hours',
        'BOOKED',
        '{"name": "Jane Doe", "email": "jane@example.com", "phone": "+1234567890"}'::jsonb,
        NOW(),
        NOW(),
        0
    );

    -- Reservation 2: COMPLETED (yesterday)
    INSERT INTO reservations (id, service_id, employee_id, merchant_id, start_time, end_time, status, customer_contact, created_at, updated_at, version)
    VALUES (
        reservation2_id,
        massage_swedish_id,
        beauty_emp2_id,
        cps_beauty_id,
        NOW() - INTERVAL '1 day' + INTERVAL '14 hours',
        NOW() - INTERVAL '1 day' + INTERVAL '15 hours',
        'COMPLETED',
        '{"name": "John Smith", "email": "john@example.com", "phone": "+1234567891"}'::jsonb,
        NOW() - INTERVAL '2 days',
        NOW() - INTERVAL '1 day',
        0
    );

END $$;

-- ============================================================
-- SUMMARY
-- ============================================================
--
-- MERCHANTS (2):
--   CPS Food (FREE plan) - demonstrates feature gating
--   CPS Beauty (PRO plan) - full features
--
-- USERS (12, all passwords: 123):
--   root          - Super Admin (sees ALL merchants)
--   food_admin    - ADMIN, CPS Food
--   food_manager  - MANAGER, CPS Food
--   food_emp1     - EMPLOYEE, CPS Food
--   food_emp2     - EMPLOYEE, CPS Food
--   beauty_admin  - ADMIN, CPS Beauty
--   beauty_manager1 - MANAGER, CPS Beauty
--   beauty_manager2 - MANAGER, CPS Beauty
--   beauty_emp1   - EMPLOYEE, CPS Beauty (Stylist Emma)
--   beauty_emp2   - EMPLOYEE, CPS Beauty (Stylist Sofia)
--   beauty_emp3   - EMPLOYEE, CPS Beauty (Therapist Max)
--   both_admin    - ADMIN, CPS Food + CPS Beauty
--
-- MANAGER HIERARCHY:
--   food_emp1, food_emp2 -> food_manager
--   beauty_emp1, beauty_emp2 -> beauty_manager1
--   beauty_emp3 -> beauty_manager2
--
-- CPS FOOD PRODUCTS (11):
--   Pizza Margherita (parent)
--     ├── Pizza Margherita Chocolate
--     ├── Pizza Margherita XL
--     └── Pizza Margherita Chocolate XL
--   Classic Burger (parent)
--     ├── Classic Burger Double
--     └── Classic Burger Cheese
--   Coffee (parent)
--     ├── Coffee Latte
--     ├── Coffee Cappuccino
--     └── Coffee Espresso
--
-- CPS FOOD SERVICES (4):
--   Catering Service (parent)
--     ├── Catering - Small Event
--     ├── Catering - Medium Event
--     └── Catering - Large Event
--
-- CPS BEAUTY SERVICES (13):
--   Hair Coloring (parent)
--     ├── Hair Coloring - Red
--     ├── Hair Coloring - Blue
--     ├── Hair Coloring - Blonde
--     └── Hair Coloring - Custom
--   Haircut (parent)
--     ├── Haircut - Basic
--     ├── Haircut - Style
--     └── Haircut - Premium
--   Massage (parent)
--     ├── Massage - Swedish
--     ├── Massage - Deep Tissue
--     └── Massage - Hot Stone
--
-- CPS BEAUTY PRODUCTS (7):
--   Shampoo (parent)
--     ├── Shampoo - Normal Hair
--     ├── Shampoo - Dry Hair
--     └── Shampoo - Oily Hair
--   Hair Gel (parent)
--     ├── Hair Gel - Strong
--     └── Hair Gel - Light
--
-- TAXES:
--   CPS Food: VAT (21%), Alcohol Tax (flat 0.50)
--   CPS Beauty: Service Tax (9%)
--
-- FEES:
--   CPS Food: Delivery Fee (5.00), Packaging Fee (1.50)
--   CPS Beauty: Service Charge (3.00), Late Cancellation Fee (10.00)
--
-- DISCOUNTS:
--   CPS Food: WELCOME10 (10%), GIFT20 (EUR 20 gift card)
--   CPS Beauty: SPADAY15 (15%), NEWCLIENT (EUR 10), GIFT50 (EUR 50 gift card), COLOR10 (10%)
--
-- STOCK: All 18 products have stock items
--
-- SAMPLE ORDERS (8):
--   Food Order 1: OPEN, UNPAID (2x Pizza, 1x Latte)
--   Food Order 2: CLOSED, PAID with CASH (1x Cheese Burger, 2x Espresso)
--   Food Order 3: CLOSED, PAID with CARD + VAT tax + delivery/packaging fees + tip
--   Food Order 4: CANCELLED (1x Classic Burger)
--   Beauty Order 1: CLOSED, PAID with CARD + 15% discount (Shampoo + Gel)
--   Beauty Order 2: CLOSED, PAID - SERVICE order (Premium Haircut) + service tax + tip
--   Beauty Order 3: REFUNDED - SERVICE order (Swedish Massage) + service tax
--   Beauty Order 4: CLOSED, PAID - SERVICE order (Deep Tissue) + tax + fee + tip + discount
--
-- SAMPLE RESERVATIONS (2):
--   Reservation 1: BOOKED for tomorrow (Hair Coloring - Red)
--   Reservation 2: COMPLETED yesterday (Massage - Swedish)
--
-- FEATURE GATING:
--   FREE (CPS Food): No inventory tracking, No SMS notifications
--   PRO (CPS Beauty): Full inventory tracking, SMS notifications enabled
