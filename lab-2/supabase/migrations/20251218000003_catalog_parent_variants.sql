-- Migration: Add parent_id for hierarchical products and services
-- Enables nested items (e.g., "Chocolate Milkshake" -> parent: "Milkshake")

-- Add parent_id to products (self-referential)
ALTER TABLE products ADD COLUMN parent_id UUID REFERENCES products(id) ON DELETE SET NULL;
CREATE INDEX idx_products_parent ON products(parent_id);

-- Add parent_id to services (self-referential)
ALTER TABLE services ADD COLUMN parent_id UUID REFERENCES services(id) ON DELETE SET NULL;
CREATE INDEX idx_services_parent ON services(parent_id);

-- Note: Existing products/services have NULL parent_id (top-level items)
-- Child items will reference their parent's UUID

COMMENT ON COLUMN products.parent_id IS 'Self-reference for hierarchical product variants (e.g., Chocolate Milkshake -> Milkshake)';
COMMENT ON COLUMN services.parent_id IS 'Self-reference for hierarchical service variants (e.g., Deep Tissue Massage -> Massage)';
