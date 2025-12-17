-- Order Enhancements Migration
-- Adds: tip_cents, subtotal_cents, tax_cents, discount_cents, total_cents columns
-- Adds: REFUNDED status to orders

-- Add tip column
ALTER TABLE "public"."orders"
ADD COLUMN IF NOT EXISTS "tip_cents" INTEGER DEFAULT 0;

-- Add order-level totals columns (persisted when order closes)
ALTER TABLE "public"."orders"
ADD COLUMN IF NOT EXISTS "subtotal_cents" INTEGER,
ADD COLUMN IF NOT EXISTS "tax_cents" INTEGER,
ADD COLUMN IF NOT EXISTS "discount_cents" INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS "total_cents" INTEGER;

-- Drop existing status constraint and add updated one with REFUNDED
ALTER TABLE "public"."orders" DROP CONSTRAINT IF EXISTS "orders_status_check";
ALTER TABLE "public"."orders" ADD CONSTRAINT "orders_status_check"
CHECK (((status)::text = ANY ((ARRAY['OPEN'::character varying, 'CLOSED'::character varying, 'CANCELLED'::character varying, 'REFUNDED'::character varying])::text[])));

-- Add comments
COMMENT ON COLUMN "public"."orders"."tip_cents" IS 'Tip amount in cents';
COMMENT ON COLUMN "public"."orders"."subtotal_cents" IS 'Sum of line totals, persisted when order closes';
COMMENT ON COLUMN "public"."orders"."tax_cents" IS 'Tax amount in cents, persisted when order closes';
COMMENT ON COLUMN "public"."orders"."discount_cents" IS 'Discount amount applied, persisted when order closes';
COMMENT ON COLUMN "public"."orders"."total_cents" IS 'Final total (subtotal + tax + tip - discount), persisted when order closes';
