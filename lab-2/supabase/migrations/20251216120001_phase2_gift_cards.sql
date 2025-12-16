-- Migration: Phase 2 - Gift Cards
-- Adds gift card functionality for payment testing

-- ============================================
-- PHASE 2: Gift Cards Table
-- ============================================

CREATE TABLE gift_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    code VARCHAR(50) NOT NULL,
    original_balance_cents INTEGER NOT NULL,
    current_balance_cents INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT true,
    expires_at TIMESTAMP(6),
    created_at TIMESTAMP(6) NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP(6),
    version BIGINT DEFAULT 0,
    UNIQUE(merchant_id, code)
);

CREATE INDEX idx_gift_cards_code ON gift_cards(code);
CREATE INDEX idx_gift_cards_merchant ON gift_cards(merchant_id);

-- ============================================
-- TEST DATA: Gift Cards
-- ============================================

-- Insert test gift cards for each merchant
INSERT INTO gift_cards (id, merchant_id, code, original_balance_cents, current_balance_cents, is_active, created_at)
SELECT gen_random_uuid(), m.id, 'GIFT10', 1000, 1000, true, NOW()
FROM merchants m
WHERE NOT EXISTS (SELECT 1 FROM gift_cards gc WHERE gc.code = 'GIFT10' AND gc.merchant_id = m.id);

INSERT INTO gift_cards (id, merchant_id, code, original_balance_cents, current_balance_cents, is_active, created_at)
SELECT gen_random_uuid(), m.id, 'GIFT25', 2500, 2500, true, NOW()
FROM merchants m
WHERE NOT EXISTS (SELECT 1 FROM gift_cards gc WHERE gc.code = 'GIFT25' AND gc.merchant_id = m.id);

INSERT INTO gift_cards (id, merchant_id, code, original_balance_cents, current_balance_cents, is_active, created_at)
SELECT gen_random_uuid(), m.id, 'GIFT50', 5000, 5000, true, NOW()
FROM merchants m
WHERE NOT EXISTS (SELECT 1 FROM gift_cards gc WHERE gc.code = 'GIFT50' AND gc.merchant_id = m.id);

INSERT INTO gift_cards (id, merchant_id, code, original_balance_cents, current_balance_cents, is_active, created_at)
SELECT gen_random_uuid(), m.id, 'GIFT100', 10000, 10000, true, NOW()
FROM merchants m
WHERE NOT EXISTS (SELECT 1 FROM gift_cards gc WHERE gc.code = 'GIFT100' AND gc.merchant_id = m.id);
