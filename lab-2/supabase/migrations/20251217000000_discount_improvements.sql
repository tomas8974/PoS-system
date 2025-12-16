-- Migration: Unify Gift Cards into Discounts
-- - Add reusable flag for gift card behavior
-- - Add product eligibility junction table
-- - Migrate gift cards to discounts
-- - Drop gift_cards table

-- ============================================
-- STEP 1: Add reusable flag to discounts
-- ============================================

-- Add reusable flag (default true for existing discounts - they're regular coupons)
ALTER TABLE discounts ADD COLUMN reusable BOOLEAN DEFAULT true;

-- ============================================
-- STEP 2: Create product eligibility junction table
-- ============================================

CREATE TABLE discount_products (
    discount_id UUID NOT NULL REFERENCES discounts(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TIMESTAMP(6) NOT NULL DEFAULT NOW(),
    PRIMARY KEY (discount_id, product_id)
);

CREATE INDEX idx_discount_products_discount ON discount_products(discount_id);
CREATE INDEX idx_discount_products_product ON discount_products(product_id);

-- ============================================
-- STEP 3: Migrate gift cards to discounts
-- ============================================

-- Insert gift cards as FIXED_AMOUNT discounts with reusable=false
-- Convert cents to dollars for discount_value (numeric 10,2)
INSERT INTO discounts (
    id,
    merchant_id,
    name,
    code,
    discount_type,
    discount_value,
    effective_from,
    effective_to,
    is_active,
    reusable,
    created_at,
    updated_at,
    version
)
SELECT
    id,
    merchant_id,
    'Gift Card ' || code,
    code,
    'FIXED_AMOUNT',
    current_balance_cents / 100.0,
    NULL,
    expires_at,
    is_active,
    false,
    created_at,
    updated_at,
    version
FROM gift_cards
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- STEP 4: Drop gift_cards table
-- ============================================

-- Drop the gift_cards table
DROP TABLE IF EXISTS gift_cards;

-- ============================================
-- STEP 5: Add test gift card discounts
-- ============================================

-- Insert test gift cards for each merchant (if not already migrated)
-- discount_value is in dollars (numeric 10,2)
INSERT INTO discounts (id, merchant_id, name, code, discount_type, discount_value, is_active, reusable, created_at)
SELECT gen_random_uuid(), m.id, 'Gift Card GIFT10', 'GIFT10', 'FIXED_AMOUNT', 10.00, true, false, NOW()
FROM merchants m
WHERE NOT EXISTS (SELECT 1 FROM discounts d WHERE d.code = 'GIFT10' AND d.merchant_id = m.id);

INSERT INTO discounts (id, merchant_id, name, code, discount_type, discount_value, is_active, reusable, created_at)
SELECT gen_random_uuid(), m.id, 'Gift Card GIFT25', 'GIFT25', 'FIXED_AMOUNT', 25.00, true, false, NOW()
FROM merchants m
WHERE NOT EXISTS (SELECT 1 FROM discounts d WHERE d.code = 'GIFT25' AND d.merchant_id = m.id);

INSERT INTO discounts (id, merchant_id, name, code, discount_type, discount_value, is_active, reusable, created_at)
SELECT gen_random_uuid(), m.id, 'Gift Card GIFT50', 'GIFT50', 'FIXED_AMOUNT', 50.00, true, false, NOW()
FROM merchants m
WHERE NOT EXISTS (SELECT 1 FROM discounts d WHERE d.code = 'GIFT50' AND d.merchant_id = m.id);

INSERT INTO discounts (id, merchant_id, name, code, discount_type, discount_value, is_active, reusable, created_at)
SELECT gen_random_uuid(), m.id, 'Gift Card GIFT100', 'GIFT100', 'FIXED_AMOUNT', 100.00, true, false, NOW()
FROM merchants m
WHERE NOT EXISTS (SELECT 1 FROM discounts d WHERE d.code = 'GIFT100' AND d.merchant_id = m.id);
