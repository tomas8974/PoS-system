-- Seed data for CPS POS System
-- All passwords: 123

-- Bcrypt hash for password '123' (work factor 10)

DO $$
DECLARE
    password_hash TEXT := '$2b$10$zq.IQX2RJsDO3R9p54ls7uFAoZY0XxMYtit3KPv057jdfIpf3aueK';

    -- Merchant IDs
    cps_food_id UUID := gen_random_uuid();
    cps_beauty_id UUID := gen_random_uuid();
    resto_id UUID := gen_random_uuid();
    spa_id UUID := gen_random_uuid();

    -- User IDs
    root_id UUID := gen_random_uuid();
    food_admin_id UUID := gen_random_uuid();
    beauty_admin_id UUID := gen_random_uuid();
    both_admin_id UUID := gen_random_uuid();
    food_manager_id UUID := gen_random_uuid();
    beauty_manager_id UUID := gen_random_uuid();
    employee_id UUID := gen_random_uuid();
    stylist_id UUID := gen_random_uuid();
    localtest_id UUID := gen_random_uuid();

    -- Restaurant Classic users
    resto_admin_id UUID := gen_random_uuid();
    resto_manager1_id UUID := gen_random_uuid();
    resto_manager2_id UUID := gen_random_uuid();
    resto_emp1_id UUID := gen_random_uuid();
    resto_emp2_id UUID := gen_random_uuid();
    resto_emp3_id UUID := gen_random_uuid();

    -- Spa Classic users
    spa_admin_id UUID := gen_random_uuid();
    spa_manager1_id UUID := gen_random_uuid();
    spa_manager2_id UUID := gen_random_uuid();
    spa_emp1_id UUID := gen_random_uuid();
    spa_emp2_id UUID := gen_random_uuid();
    spa_emp3_id UUID := gen_random_uuid();

    -- CPS Food Product Parent IDs (categories)
    burgers_id UUID := gen_random_uuid();
    pizza_id UUID := gen_random_uuid();
    drinks_id UUID := gen_random_uuid();
    sides_id UUID := gen_random_uuid();
    desserts_id UUID := gen_random_uuid();

    -- CPS Food Product Child IDs
    classic_burger_id UUID := gen_random_uuid();
    spicy_burger_id UUID := gen_random_uuid();
    cheese_burger_id UUID := gen_random_uuid();
    margherita_id UUID := gen_random_uuid();
    pepperoni_id UUID := gen_random_uuid();
    veggie_pizza_id UUID := gen_random_uuid();
    soda_id UUID := gen_random_uuid();
    coffee_id UUID := gen_random_uuid();
    beer_id UUID := gen_random_uuid();
    milkshake_id UUID := gen_random_uuid();
    fries_id UUID := gen_random_uuid();
    nachos_id UUID := gen_random_uuid();
    salad_id UUID := gen_random_uuid();
    ice_cream_id UUID := gen_random_uuid();
    cheesecake_id UUID := gen_random_uuid();

    -- CPS Beauty Service Parent IDs (categories)
    hair_services_id UUID := gen_random_uuid();
    nail_services_id UUID := gen_random_uuid();
    body_treatments_id UUID := gen_random_uuid();

    -- CPS Beauty Service Child IDs
    haircut_id UUID := gen_random_uuid();
    hair_coloring_id UUID := gen_random_uuid();
    balayage_id UUID := gen_random_uuid();
    beard_trim_id UUID := gen_random_uuid();
    manicure_id UUID := gen_random_uuid();
    pedicure_id UUID := gen_random_uuid();
    gel_nails_id UUID := gen_random_uuid();
    massage_id UUID := gen_random_uuid();
    deep_tissue_id UUID := gen_random_uuid();
    facial_id UUID := gen_random_uuid();

BEGIN
    -- ============================================================
    -- MERCHANTS
    -- ============================================================

    INSERT INTO merchants (id, name, phone, email, plan, created_at, updated_at, version)
    VALUES
        (cps_food_id, 'CPS Food', '+1-555-1001', 'food@cps.test', 'PRO', NOW(), NOW(), 0),
        (cps_beauty_id, 'CPS Beauty', '+1-555-1002', 'beauty@cps.test', 'PRO', NOW(), NOW(), 0),
        (resto_id, 'Restaurant Classic', '+1-555-0101', 'contact@resto-classic.test', 'PRO', NOW(), NOW(), 0),
        (spa_id, 'Spa Classic', '+1-555-0102', 'contact@spa-classic.test', 'PRO', NOW(), NOW(), 0);

    -- ============================================================
    -- CPS USERS
    -- ============================================================

    -- Root (Super Admin) - username='root' makes this the super admin
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (root_id, 'root', 'root', 'Root Administrator', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO admins (id, created_at, updated_at)
    VALUES (root_id, NOW(), NOW());

    -- Food Admin
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (food_admin_id, 'food_admin', 'food_admin', 'Food Admin', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO admins (id, created_at, updated_at)
    VALUES (food_admin_id, NOW(), NOW());

    -- Beauty Admin
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (beauty_admin_id, 'beauty_admin', 'beauty_admin', 'Beauty Admin', password_hash, 'ADMIN', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0);

    INSERT INTO admins (id, created_at, updated_at)
    VALUES (beauty_admin_id, NOW(), NOW());

    -- Both Admin (can see CPS Food and CPS Beauty)
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (both_admin_id, 'both_admin', 'both_admin', 'Both Admin', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO admins (id, created_at, updated_at)
    VALUES (both_admin_id, NOW(), NOW());

    -- Food Manager
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (food_manager_id, 'food_manager', 'food_manager', 'Food Manager', password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO managers (id, merchant_id, created_at, updated_at)
    VALUES (food_manager_id, cps_food_id, NOW(), NOW());

    -- Beauty Manager
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (beauty_manager_id, 'beauty_manager', 'beauty_manager', 'Beauty Manager', password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0);

    INSERT INTO managers (id, merchant_id, created_at, updated_at)
    VALUES (beauty_manager_id, cps_beauty_id, NOW(), NOW());

    -- Employee (Food)
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (employee_id, 'employee', 'employee', 'Food Employee', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO employees (id, merchant_id, service_role, status, created_at, updated_at)
    VALUES (employee_id, cps_food_id, 'FOOD_SERVICE', 'ACTIVE', NOW(), NOW());

    -- Stylist (Beauty)
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (stylist_id, 'stylist', 'stylist', 'Stylist', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', cps_beauty_id, NOW(), NOW(), 0);

    INSERT INTO employees (id, merchant_id, service_role, status, created_at, updated_at)
    VALUES (stylist_id, cps_beauty_id, 'BEAUTY_SPA', 'ACTIVE', NOW(), NOW());

    -- Local Test User (for local docker testing only)
    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (localtest_id, 'localtest', 'localtest', 'Local Test User', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', cps_food_id, NOW(), NOW(), 0);

    INSERT INTO employees (id, merchant_id, service_role, status, created_at, updated_at)
    VALUES (localtest_id, cps_food_id, 'FOOD_SERVICE', 'ACTIVE', NOW(), NOW());

    -- ============================================================
    -- RESTAURANT CLASSIC USERS
    -- ============================================================

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (resto_admin_id, 'resto_admin1', 'resto_admin1', 'Resto Admin One', password_hash, 'ADMIN', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0);
    INSERT INTO admins (id) VALUES (resto_admin_id);

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (resto_manager1_id, 'resto_manager1', 'resto_manager1', 'Resto Manager One', password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0),
        (resto_manager2_id, 'resto_manager2', 'resto_manager2', 'Resto Manager Two', password_hash, 'MANAGER', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0);
    INSERT INTO managers (id, merchant_id) VALUES (resto_manager1_id, resto_id), (resto_manager2_id, resto_id);

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (resto_emp1_id, 'resto_emp1', 'resto_emp1', 'Resto Employee One', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0),
        (resto_emp2_id, 'resto_emp2', 'resto_emp2', 'Resto Employee Two', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0),
        (resto_emp3_id, 'resto_emp3', 'resto_emp3', 'Resto Employee Three', password_hash, 'EMPLOYEE', 'FOOD_SERVICE', 'ACTIVE', resto_id, NOW(), NOW(), 0);
    INSERT INTO employees (id, merchant_id, service_role, status) VALUES
        (resto_emp1_id, resto_id, 'FOOD_SERVICE', 'ACTIVE'),
        (resto_emp2_id, resto_id, 'FOOD_SERVICE', 'ACTIVE'),
        (resto_emp3_id, resto_id, 'FOOD_SERVICE', 'ACTIVE');

    -- ============================================================
    -- SPA CLASSIC USERS
    -- ============================================================

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES (spa_admin_id, 'spa_admin1', 'spa_admin1', 'Spa Admin One', password_hash, 'ADMIN', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0);
    INSERT INTO admins (id) VALUES (spa_admin_id);

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (spa_manager1_id, 'spa_manager1', 'spa_manager1', 'Spa Manager One', password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0),
        (spa_manager2_id, 'spa_manager2', 'spa_manager2', 'Spa Manager Two', password_hash, 'MANAGER', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0);
    INSERT INTO managers (id, merchant_id) VALUES (spa_manager1_id, spa_id), (spa_manager2_id, spa_id);

    INSERT INTO users (id, email, username, full_name, password_hash, role, employee_type, status, merchant_id, created_at, updated_at, version)
    VALUES
        (spa_emp1_id, 'spa_emp1', 'spa_emp1', 'Spa Employee One', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0),
        (spa_emp2_id, 'spa_emp2', 'spa_emp2', 'Spa Employee Two', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0),
        (spa_emp3_id, 'spa_emp3', 'spa_emp3', 'Spa Employee Three', password_hash, 'EMPLOYEE', 'BEAUTY_SPA', 'ACTIVE', spa_id, NOW(), NOW(), 0);
    INSERT INTO employees (id, merchant_id, service_role, status) VALUES
        (spa_emp1_id, spa_id, 'BEAUTY_SPA', 'ACTIVE'),
        (spa_emp2_id, spa_id, 'BEAUTY_SPA', 'ACTIVE'),
        (spa_emp3_id, spa_id, 'BEAUTY_SPA', 'ACTIVE');

    -- ============================================================
    -- ADMIN MERCHANT VISIBILITY
    -- ============================================================

    -- food_admin can see CPS Food only
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (food_admin_id, cps_food_id);

    -- beauty_admin can see CPS Beauty only
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (beauty_admin_id, cps_beauty_id);

    -- both_admin can see both CPS Food and CPS Beauty
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (both_admin_id, cps_food_id);
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (both_admin_id, cps_beauty_id);

    -- resto_admin1 can see Restaurant Classic
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (resto_admin_id, resto_id);

    -- spa_admin1 can see Spa Classic
    INSERT INTO admin_merchants (admin_id, merchant_id) VALUES (spa_admin_id, spa_id);

    -- ============================================================
    -- GIFT CARDS (Discounts with reusable=false) - BASKET ONLY
    -- ============================================================

    INSERT INTO discounts (id, name, code, discount_type, discount_value, is_active, reusable, merchant_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'Gift Card $10', 'GIFT10', 'FIXED_AMOUNT', 10.00, true, false, cps_food_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Gift Card $25', 'GIFT25', 'FIXED_AMOUNT', 25.00, true, false, cps_food_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Gift Card $50', 'GIFT50', 'FIXED_AMOUNT', 50.00, true, false, cps_food_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Gift Card $100', 'GIFT100', 'FIXED_AMOUNT', 100.00, true, false, cps_food_id, NOW(), NOW(), 0);

    -- ============================================================
    -- BASKET-WIDE DISCOUNTS (empty eligibility = whole order)
    -- ============================================================

    INSERT INTO discounts (id, name, code, discount_type, discount_value, is_active, reusable, merchant_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'Summer Sale 10%', 'SUMMER10', 'PERCENTAGE', 10.00, true, true, cps_food_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Welcome $5 Off', 'WELCOME5', 'FIXED_AMOUNT', 5.00, true, true, cps_food_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Spa Day 15%', 'SPADAY15', 'PERCENTAGE', 15.00, true, true, cps_beauty_id, NOW(), NOW(), 0);

    -- ============================================================
    -- ITEM-SPECIFIC DISCOUNTS (with product/service eligibility)
    -- ============================================================

    -- Pizza discount - 15% off all pizzas
    INSERT INTO discounts (id, name, code, discount_type, discount_value, is_active, reusable, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'Pizza Party 15%', 'PIZZA15', 'PERCENTAGE', 15.00, true, true, cps_food_id, NOW(), NOW(), 0);

    -- Link pizza discount to all pizza products
    INSERT INTO discount_products (discount_id, product_id)
    SELECT d.id, p.id
    FROM discounts d, products p
    WHERE d.code = 'PIZZA15'
      AND d.merchant_id = cps_food_id
      AND (p.id = pizza_id OR p.parent_id = pizza_id);

    -- Burger discount - €2 off any burger
    INSERT INTO discounts (id, name, code, discount_type, discount_value, is_active, reusable, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'Burger Deal €2', 'BURGER2', 'FIXED_AMOUNT', 2.00, true, true, cps_food_id, NOW(), NOW(), 0);

    -- Link burger discount to all burger products
    INSERT INTO discount_products (discount_id, product_id)
    SELECT d.id, p.id
    FROM discounts d, products p
    WHERE d.code = 'BURGER2'
      AND d.merchant_id = cps_food_id
      AND (p.id = burgers_id OR p.parent_id = burgers_id);

    -- Happy Hour drinks - 20% off all drinks
    INSERT INTO discounts (id, name, code, discount_type, discount_value, is_active, reusable, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'Happy Hour 20%', 'HAPPY20', 'PERCENTAGE', 20.00, true, true, cps_food_id, NOW(), NOW(), 0);

    -- Link happy hour to all drink products
    INSERT INTO discount_products (discount_id, product_id)
    SELECT d.id, p.id
    FROM discounts d, products p
    WHERE d.code = 'HAPPY20'
      AND d.merchant_id = cps_food_id
      AND (p.id = drinks_id OR p.parent_id = drinks_id);

    -- Hair services discount - 10% off haircuts and styling
    INSERT INTO discounts (id, name, code, discount_type, discount_value, is_active, reusable, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'Hair Special 10%', 'HAIR10', 'PERCENTAGE', 10.00, true, true, cps_beauty_id, NOW(), NOW(), 0);

    -- Link hair discount to hair services
    INSERT INTO discount_services (discount_id, service_id)
    SELECT d.id, s.id
    FROM discounts d, services s
    WHERE d.code = 'HAIR10'
      AND d.merchant_id = cps_beauty_id
      AND (s.id = hair_services_id OR s.parent_id = hair_services_id);

    -- Nail special - €5 off nails
    INSERT INTO discounts (id, name, code, discount_type, discount_value, is_active, reusable, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'Nail Special €5', 'NAIL5', 'FIXED_AMOUNT', 5.00, true, true, cps_beauty_id, NOW(), NOW(), 0);

    -- Link nail discount to nail services
    INSERT INTO discount_services (discount_id, service_id)
    SELECT d.id, s.id
    FROM discounts d, services s
    WHERE d.code = 'NAIL5'
      AND d.merchant_id = cps_beauty_id
      AND (s.id = nail_services_id OR s.parent_id = nail_services_id);

    -- ============================================================
    -- TAXES
    -- ============================================================

    INSERT INTO taxes (id, name, type, value, merchant_id, is_active, created_at, updated_at, version)
    VALUES
        -- CPS Food taxes
        (gen_random_uuid(), 'VAT', 'PERCENTAGE', 21, cps_food_id, true, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Alcohol Tax', 'FLAT', 50, cps_food_id, true, NOW(), NOW(), 0),  -- 50 cents
        -- CPS Beauty taxes
        (gen_random_uuid(), 'Service Tax', 'PERCENTAGE', 6.00, cps_beauty_id, true, NOW(), NOW(), 0),
        -- Restaurant Classic taxes
        (gen_random_uuid(), 'Standard Tax', 'PERCENTAGE', 7.00, resto_id, true, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Bottle Deposit', 'FLAT', 25, resto_id, true, NOW(), NOW(), 0),  -- 25 cents
        -- Spa Classic taxes
        (gen_random_uuid(), 'Spa Tax', 'PERCENTAGE', 5.50, spa_id, true, NOW(), NOW(), 0);

    -- ============================================================
    -- PRODUCTS (CPS Food) - Hierarchical: 5 parents + 15 variants
    -- Parents are orderable (default option), variants are specific options
    -- ============================================================

    -- Parent products (orderable with real prices)
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (burgers_id, 'Burger', 'Classic beef burger', 10.99, 'BURGER', cps_food_id, NULL, NOW(), NOW(), 0),
        (pizza_id, 'Pizza', 'Fresh baked pizza', 14.99, 'PIZZA', cps_food_id, NULL, NOW(), NOW(), 0),
        (drinks_id, 'Drink', 'Refreshing beverage', 2.99, 'DRINK', cps_food_id, NULL, NOW(), NOW(), 0),
        (sides_id, 'Side', 'Perfect accompaniment', 4.99, 'SIDE', cps_food_id, NULL, NOW(), NOW(), 0),
        (desserts_id, 'Dessert', 'Sweet treat', 5.99, 'DESSERT', cps_food_id, NULL, NOW(), NOW(), 0);

    -- Burger variants
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (classic_burger_id, 'Classic', 'Original recipe with lettuce and tomato', 10.99, 'BURGER-CLASSIC', cps_food_id, burgers_id, NOW(), NOW(), 0),
        (spicy_burger_id, 'Spicy', 'With jalapenos and spicy sauce', 11.99, 'BURGER-SPICY', cps_food_id, burgers_id, NOW(), NOW(), 0),
        (cheese_burger_id, 'Cheese', 'Double cheese beef burger', 12.49, 'BURGER-CHEESE', cps_food_id, burgers_id, NOW(), NOW(), 0);

    -- Pizza variants
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (margherita_id, 'Margherita', 'Classic with fresh basil', 14.99, 'PIZZA-MARGHERITA', cps_food_id, pizza_id, NOW(), NOW(), 0),
        (pepperoni_id, 'Pepperoni', 'Loaded with pepperoni slices', 16.99, 'PIZZA-PEPPERONI', cps_food_id, pizza_id, NOW(), NOW(), 0),
        (veggie_pizza_id, 'Veggie', 'Fresh vegetables and mozzarella', 15.99, 'PIZZA-VEGGIE', cps_food_id, pizza_id, NOW(), NOW(), 0);

    -- Drink variants
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (soda_id, 'Soda', 'Refreshing cola drink', 2.99, 'DRINK-SODA', cps_food_id, drinks_id, NOW(), NOW(), 0),
        (coffee_id, 'Coffee', 'Freshly brewed coffee', 3.99, 'DRINK-COFFEE', cps_food_id, drinks_id, NOW(), NOW(), 0),
        (beer_id, 'Beer', 'Draft lager beer', 5.99, 'DRINK-BEER', cps_food_id, drinks_id, NOW(), NOW(), 0),
        (milkshake_id, 'Milkshake', 'Creamy vanilla milkshake', 4.99, 'DRINK-SHAKE', cps_food_id, drinks_id, NOW(), NOW(), 0);

    -- Side variants
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (fries_id, 'Fries', 'Crispy golden french fries', 4.99, 'SIDE-FRIES', cps_food_id, sides_id, NOW(), NOW(), 0),
        (nachos_id, 'Nachos', 'Loaded with cheese and jalapenos', 9.99, 'SIDE-NACHOS', cps_food_id, sides_id, NOW(), NOW(), 0),
        (salad_id, 'Salad', 'Fresh garden salad', 8.99, 'SIDE-SALAD', cps_food_id, sides_id, NOW(), NOW(), 0);

    -- Dessert variants
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (ice_cream_id, 'Ice Cream', 'Vanilla ice cream sundae', 5.99, 'DESSERT-ICE', cps_food_id, desserts_id, NOW(), NOW(), 0),
        (cheesecake_id, 'Cheesecake', 'New York style cheesecake', 6.99, 'DESSERT-CAKE', cps_food_id, desserts_id, NOW(), NOW(), 0);

    -- Products for Restaurant Classic - 8 items
    INSERT INTO products (id, name, description, base_price, sku, merchant_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'Steak', 'Prime ribeye steak', 29.99, 'STEAK001', resto_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Pasta', 'Spaghetti carbonara', 16.99, 'PASTA001', resto_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Wine', 'House red wine (glass)', 9.99, 'WINE001', resto_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Dessert', 'Chocolate lava cake', 8.99, 'DESSERT001', resto_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Lobster', 'Maine lobster tail with butter', 45.99, 'LOBSTER001', resto_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Caesar Salad', 'Classic Caesar salad with croutons', 12.99, 'CAESAR001', resto_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Sparkling Water', 'Premium sparkling water', 4.99, 'SPARKLING001', resto_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Tiramisu', 'Italian tiramisu dessert', 9.99, 'TIRAMISU001', resto_id, NOW(), NOW(), 0);

    -- ============================================================
    -- SERVICES (CPS Beauty) - Hierarchical: 3 parents + 10 variants
    -- Parents are bookable (default option), variants are specific options
    -- ============================================================

    -- Parent services (bookable with real prices and durations)
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (hair_services_id, 'Hair', 'Professional hair service', 25.00, 30, false, cps_beauty_id, NULL, NOW(), NOW(), 0),
        (nail_services_id, 'Nails', 'Professional nail care', 35.00, 45, false, cps_beauty_id, NULL, NOW(), NOW(), 0),
        (body_treatments_id, 'Body', 'Relaxing body treatment', 60.00, 60, false, cps_beauty_id, NULL, NOW(), NOW(), 0);

    -- Hair service variants
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (haircut_id, 'Haircut', 'Professional haircut and styling', 25.00, 30, false, cps_beauty_id, hair_services_id, NOW(), NOW(), 0),
        (hair_coloring_id, 'Coloring', 'Full hair coloring service', 75.00, 90, false, cps_beauty_id, hair_services_id, NOW(), NOW(), 0),
        (balayage_id, 'Balayage', 'Hand-painted balayage highlights', 120.00, 120, false, cps_beauty_id, hair_services_id, NOW(), NOW(), 0),
        (beard_trim_id, 'Beard Trim', 'Professional beard shaping and trim', 15.00, 15, false, cps_beauty_id, hair_services_id, NOW(), NOW(), 0);

    -- Nail service variants
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (manicure_id, 'Manicure', 'Classic manicure with polish', 35.00, 45, false, cps_beauty_id, nail_services_id, NOW(), NOW(), 0),
        (pedicure_id, 'Pedicure', 'Spa pedicure treatment', 45.00, 60, false, cps_beauty_id, nail_services_id, NOW(), NOW(), 0),
        (gel_nails_id, 'Gel Nails', 'Long-lasting gel nail application', 50.00, 60, false, cps_beauty_id, nail_services_id, NOW(), NOW(), 0);

    -- Body treatment variants
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, parent_id, created_at, updated_at, version)
    VALUES
        (massage_id, 'Massage', 'Relaxing full body massage', 60.00, 60, false, cps_beauty_id, body_treatments_id, NOW(), NOW(), 0),
        (deep_tissue_id, 'Deep Tissue', 'Therapeutic deep tissue massage', 80.00, 75, false, cps_beauty_id, body_treatments_id, NOW(), NOW(), 0),
        (facial_id, 'Facial', 'Deep cleansing facial', 55.00, 45, false, cps_beauty_id, body_treatments_id, NOW(), NOW(), 0);

    -- Services for Spa Classic - 8 items
    INSERT INTO services (id, name, description, base_price, duration_minutes, is_fee, merchant_id, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), 'Swedish Massage', 'Traditional Swedish massage', 80.00, 60, false, spa_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Hot Stone', 'Hot stone therapy massage', 95.00, 75, false, spa_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Body Wrap', 'Detoxifying body wrap', 70.00, 60, false, spa_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Aromatherapy', 'Aromatherapy massage session', 85.00, 60, false, spa_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Couples Massage', 'Side-by-side massage for two', 150.00, 90, false, spa_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Detox Facial', 'Deep detoxifying facial treatment', 70.00, 50, false, spa_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Reflexology', 'Therapeutic foot reflexology', 55.00, 45, false, spa_id, NOW(), NOW(), 0),
        (gen_random_uuid(), 'Sauna Session', 'Private sauna session', 25.00, 30, false, spa_id, NOW(), NOW(), 0);

    -- ============================================================
    -- STOCK ITEMS (for all orderable products - parents AND variants)
    -- ============================================================

    -- Stock for parent products (orderable as default option)
    INSERT INTO stock_items (id, product_id, merchant_id, quantity_on_hand, reserved_quantity, created_at, updated_at, version)
    VALUES
        (gen_random_uuid(), burgers_id, cps_food_id, 100, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), pizza_id, cps_food_id, 75, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), drinks_id, cps_food_id, 300, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), sides_id, cps_food_id, 150, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), desserts_id, cps_food_id, 60, 0, NOW(), NOW(), 0);

    -- Stock for variant products
    INSERT INTO stock_items (id, product_id, merchant_id, quantity_on_hand, reserved_quantity, created_at, updated_at, version)
    VALUES
        -- Burger variants
        (gen_random_uuid(), classic_burger_id, cps_food_id, 50, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), spicy_burger_id, cps_food_id, 35, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), cheese_burger_id, cps_food_id, 25, 0, NOW(), NOW(), 0),
        -- Pizza variants
        (gen_random_uuid(), margherita_id, cps_food_id, 30, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), pepperoni_id, cps_food_id, 25, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), veggie_pizza_id, cps_food_id, 20, 0, NOW(), NOW(), 0),
        -- Drink variants
        (gen_random_uuid(), soda_id, cps_food_id, 200, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), coffee_id, cps_food_id, 150, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), beer_id, cps_food_id, 80, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), milkshake_id, cps_food_id, 60, 0, NOW(), NOW(), 0),
        -- Side variants
        (gen_random_uuid(), fries_id, cps_food_id, 100, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), nachos_id, cps_food_id, 45, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), salad_id, cps_food_id, 25, 0, NOW(), NOW(), 0),
        -- Dessert variants
        (gen_random_uuid(), ice_cream_id, cps_food_id, 40, 0, NOW(), NOW(), 0),
        (gen_random_uuid(), cheesecake_id, cps_food_id, 20, 0, NOW(), NOW(), 0);

    -- Create stock items for Restaurant Classic products
    INSERT INTO stock_items (id, product_id, merchant_id, quantity_on_hand, reserved_quantity, created_at, updated_at, version)
    SELECT gen_random_uuid(), p.id, p.merchant_id,
           CASE
               WHEN p.name = 'Steak' THEN 25
               WHEN p.name = 'Pasta' THEN 40
               WHEN p.name = 'Wine' THEN 100
               WHEN p.name = 'Dessert' THEN 30
               WHEN p.name = 'Lobster' THEN 15
               WHEN p.name = 'Caesar Salad' THEN 35
               WHEN p.name = 'Sparkling Water' THEN 80
               WHEN p.name = 'Tiramisu' THEN 25
               ELSE 30
           END,
           0, NOW(), NOW(), 0
    FROM products p WHERE p.merchant_id = resto_id;

    -- ============================================================
    -- SAMPLE ORDERS (CPS Food)
    -- ============================================================

    -- Order 1: Closed and paid
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, closed_at, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'CLOSED', 'PAID', employee_id, cps_food_id, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day', NOW(), 0);

    -- Order 2: Open
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'OPEN', 'UNPAID', employee_id, cps_food_id, NOW(), NOW(), 0);

    -- Order 3: Closed and paid (Restaurant Classic)
    INSERT INTO orders (id, status, payment_status, created_by, merchant_id, closed_at, created_at, updated_at, version)
    VALUES (gen_random_uuid(), 'CLOSED', 'PAID', resto_emp1_id, resto_id, NOW() - INTERVAL '2 hours', NOW() - INTERVAL '3 hours', NOW(), 0);

END $$;

-- ============================================================
-- SUMMARY
-- ============================================================
--
-- Merchants:
--   - CPS Food (PRO)
--   - CPS Beauty (PRO)
--   - Restaurant Classic (PRO)
--   - Spa Classic (PRO)
--
-- Users (all passwords: 123):
--   root           - Super Admin (username='root') - sees ALL merchants
--   food_admin     - ADMIN, CPS Food
--   beauty_admin   - ADMIN, CPS Beauty
--   both_admin     - ADMIN, CPS Food + CPS Beauty
--   food_manager   - MANAGER, CPS Food
--   beauty_manager - MANAGER, CPS Beauty
--   employee       - EMPLOYEE, CPS Food
--   stylist        - EMPLOYEE, CPS Beauty
--   localtest      - EMPLOYEE, CPS Food (local testing only)
--   resto_admin1   - ADMIN, Restaurant Classic
--   resto_manager1 - MANAGER, Restaurant Classic
--   resto_manager2 - MANAGER, Restaurant Classic
--   resto_emp1-3   - EMPLOYEE, Restaurant Classic
--   spa_admin1     - ADMIN, Spa Classic
--   spa_manager1   - MANAGER, Spa Classic
--   spa_manager2   - MANAGER, Spa Classic
--   spa_emp1-3     - EMPLOYEE, Spa Classic
--
-- Gift Cards (basket-only): GIFT10, GIFT25, GIFT50, GIFT100
--
-- Basket-Wide Discounts (no item restrictions):
--   CPS Food: SUMMER10 (10% off), WELCOME5 ($5 off)
--   CPS Beauty: SPADAY15 (15% off)
--
-- Item-Specific Discounts (with product/service eligibility):
--   CPS Food:
--     PIZZA15 (15% off pizzas), BURGER2 ($2 off burgers), HAPPY20 (20% off drinks)
--   CPS Beauty:
--     HAIR10 (10% off hair services), NAIL5 ($5 off nail services)
--
-- Taxes:
--   CPS Food: VAT (21%), Alcohol Tax ($0.50 flat)
--   CPS Beauty: Service Tax (6%)
--   Restaurant Classic: Standard Tax (7%), Bottle Deposit ($0.25 flat)
--   Spa Classic: Spa Tax (5.5%)
--
-- Products (CPS Food - 5 parents + 15 children with stock):
--   Burgers (parent)
--     ├── Classic Burger (50), Spicy Burger (35), Cheese Burger (25)
--   Pizza (parent)
--     ├── Margherita (30), Pepperoni (25), Veggie (20)
--   Drinks (parent)
--     ├── Soda (200), Coffee (150), Beer (80), Milkshake (60)
--   Sides (parent)
--     ├── Fries (100), Nachos (45), Salad (25)
--   Desserts (parent)
--     ├── Ice Cream (40), Cheesecake (20)
--
-- Products (Resto - 8 items with stock):
--   Steak (25), Pasta (40), Wine (100), Dessert (30),
--   Lobster (15), Caesar Salad (35), Sparkling Water (80), Tiramisu (25)
--
-- Services (CPS Beauty - 3 parents + 10 children):
--   Hair Services (parent)
--     ├── Haircut (30min), Hair Coloring (90min), Balayage (120min), Beard Trim (15min)
--   Nail Services (parent)
--     ├── Manicure (45min), Pedicure (60min), Gel Nails (60min)
--   Body Treatments (parent)
--     ├── Massage (60min), Deep Tissue Massage (75min), Facial (45min)
--
-- Services (Spa - 8 items, flat):
--   Swedish Massage (60min), Hot Stone (75min), Body Wrap (60min), Aromatherapy (60min),
--   Couples Massage (90min), Detox Facial (50min), Reflexology (45min), Sauna Session (30min)
--
-- Stock Items: Only child products have stock items (parent categories don't need stock)
--
-- Sample Orders: 3 orders (2 CPS Food, 1 Restaurant Classic)
