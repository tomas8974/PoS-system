-- Migration: Add variation_id to order_lines
-- Tracks which ProductVariation was ordered

ALTER TABLE order_lines ADD COLUMN variation_id UUID REFERENCES product_variations(id) ON DELETE SET NULL;
CREATE INDEX idx_order_lines_variation ON order_lines(variation_id);

COMMENT ON COLUMN order_lines.variation_id IS 'ProductVariation selected for this line (e.g., Large, Medium, etc.)';
