-- Create customers table
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(100),
    address TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(store_id, phone)
);

CREATE INDEX idx_customer_store_phone ON customers(store_id, phone);
CREATE INDEX idx_customer_store_name ON customers(store_id, name);

-- Add customer_id to bills table
ALTER TABLE bills ADD COLUMN customer_id UUID REFERENCES customers(id) ON DELETE SET NULL;
CREATE INDEX idx_bill_customer ON bills(customer_id);

-- Add payment_mode to bills table
ALTER TABLE bills ADD COLUMN payment_mode VARCHAR(20) DEFAULT 'CASH' CHECK (payment_mode IN ('CASH', 'UPI', 'CARD', 'CREDIT'));

-- Add notes to bills table
ALTER TABLE bills ADD COLUMN notes TEXT;

