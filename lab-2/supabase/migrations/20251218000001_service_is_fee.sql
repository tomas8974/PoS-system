-- Migration: Add is_fee flag to services
-- This is a display flag to indicate if a service is a fee (e.g., "Service Fee")
-- vs a regular service (e.g., "Haircut"). No special pricing logic.

ALTER TABLE services ADD COLUMN is_fee BOOLEAN NOT NULL DEFAULT false;

-- All existing services default to non-fee
COMMENT ON COLUMN services.is_fee IS 'Display flag: true = shown as fee on receipt, false = regular service';
