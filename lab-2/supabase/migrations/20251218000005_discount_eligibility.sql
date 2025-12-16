-- Migration: Add service eligibility to discounts
-- Create discount_services junction table for service-specific discounts

CREATE TABLE discount_services (
    discount_id UUID NOT NULL REFERENCES discounts(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    created_at TIMESTAMP(6) NOT NULL DEFAULT NOW(),
    PRIMARY KEY (discount_id, service_id)
);

CREATE INDEX idx_discount_services_discount ON discount_services(discount_id);
CREATE INDEX idx_discount_services_service ON discount_services(service_id);

COMMENT ON TABLE discount_services IS 'Junction table for discounts applicable to specific services';
