-- V1__initial_schema.sql
-- Initial database schema for CPS (Centralized Point of Sales)

-- =============================================
-- MERCHANTS TABLE
-- =============================================
CREATE TABLE merchants (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    owner_user_id UUID,
    address JSONB,
    phone VARCHAR(255),
    email VARCHAR(255),
    plan VARCHAR(50) NOT NULL DEFAULT 'FREE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

-- =============================================
-- USERS TABLE
-- =============================================
CREATE TABLE users (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    employee_type VARCHAR(50),
    password_hash VARCHAR(255) NOT NULL,
    hire_date TIMESTAMP,
    salary NUMERIC(19, 2),
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_users_merchant ON users(merchant_id);
CREATE INDEX idx_users_email ON users(email);

-- =============================================
-- TAX RATES TABLE
-- =============================================
CREATE TABLE tax_rates (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    name VARCHAR(255) NOT NULL,
    rate_percent NUMERIC(5, 2) NOT NULL,
    effective_from TIMESTAMP NOT NULL,
    effective_to TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_tax_rates_merchant ON tax_rates(merchant_id);

-- =============================================
-- PRODUCTS TABLE
-- =============================================
CREATE TABLE products (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(255),
    description TEXT,
    base_price NUMERIC(10, 2) NOT NULL,
    tax_rate_id UUID REFERENCES tax_rates(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_products_merchant ON products(merchant_id);

-- =============================================
-- SERVICES TABLE
-- =============================================
CREATE TABLE services (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    name VARCHAR(255) NOT NULL,
    description VARCHAR(255),
    duration_minutes INTEGER,
    base_price NUMERIC(10, 2) NOT NULL,
    tax_rate_id UUID REFERENCES tax_rates(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_services_merchant ON services(merchant_id);

-- =============================================
-- PRODUCT VARIATIONS TABLE
-- =============================================
CREATE TABLE product_variations (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    price_modifier_cents INTEGER,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_product_variations_product ON product_variations(product_id);

-- =============================================
-- ORDERS TABLE
-- =============================================
CREATE TABLE orders (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    created_by UUID NOT NULL REFERENCES users(id),
    status VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    payment_status VARCHAR(50) NOT NULL DEFAULT 'UNPAID',
    closed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_orders_merchant ON orders(merchant_id);
CREATE INDEX idx_orders_created_by ON orders(created_by);
CREATE INDEX idx_orders_status ON orders(status);

-- =============================================
-- ORDER LINES TABLE
-- =============================================
CREATE TABLE order_lines (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    service_id UUID REFERENCES services(id),
    employee_id UUID REFERENCES users(id),
    quantity INTEGER NOT NULL,
    unit_price_cents INTEGER NOT NULL,
    tax_rate_id UUID REFERENCES tax_rates(id),
    line_total_cents INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_order_lines_order ON order_lines(order_id);

-- =============================================
-- ORDER PAYMENTS TABLE
-- =============================================
CREATE TABLE order_payments (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders(id),
    payment_method VARCHAR(50) NOT NULL,
    gateway_ref_id VARCHAR(255),
    amount_cents INTEGER NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'AUTHORIZED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_order_payments_order ON order_payments(order_id);
CREATE INDEX idx_order_payments_gateway_ref ON order_payments(gateway_ref_id);

-- =============================================
-- REFUNDS TABLE
-- =============================================
CREATE TABLE refunds (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders(id),
    order_payment_id UUID NOT NULL REFERENCES order_payments(id),
    amount_cents INTEGER NOT NULL,
    reason TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_refunds_order ON refunds(order_id);

-- =============================================
-- DISCOUNTS TABLE
-- =============================================
CREATE TABLE discounts (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(255),
    discount_type VARCHAR(50) NOT NULL,
    discount_value NUMERIC(10, 2),
    effective_from TIMESTAMP,
    effective_to TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_discounts_merchant ON discounts(merchant_id);
CREATE INDEX idx_discounts_code ON discounts(code);

-- =============================================
-- RESERVATIONS TABLE
-- =============================================
CREATE TABLE reservations (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    customer_contact JSONB,
    service_id UUID NOT NULL REFERENCES services(id),
    employee_id UUID NOT NULL REFERENCES users(id),
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'BOOKED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_reservations_merchant ON reservations(merchant_id);
CREATE INDEX idx_reservations_employee ON reservations(employee_id);
CREATE INDEX idx_reservations_start_time ON reservations(start_time);

-- =============================================
-- STOCK ITEMS TABLE
-- =============================================
CREATE TABLE stock_items (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL UNIQUE REFERENCES products(id),
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    quantity_on_hand INTEGER NOT NULL DEFAULT 0,
    reserved_quantity INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

CREATE INDEX idx_stock_items_merchant ON stock_items(merchant_id);

-- =============================================
-- ACTION LOGS TABLE (Audit)
-- =============================================
CREATE TABLE action_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_user_id UUID,
    action_type VARCHAR(255) NOT NULL,
    target_type VARCHAR(255) NOT NULL,
    target_id UUID,
    data_before JSONB,
    data_after JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_action_logs_actor ON action_logs(actor_user_id);
CREATE INDEX idx_action_logs_target ON action_logs(target_type, target_id);
CREATE INDEX idx_action_logs_action_type ON action_logs(action_type);
