-- Create stores table
CREATE TABLE stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    address TEXT NOT NULL,
    gst_number VARCHAR(50),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    username VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'MANAGER', 'PHARMACIST')),
    active BOOLEAN NOT NULL DEFAULT true,
    UNIQUE(store_id, username)
);

CREATE INDEX idx_user_store_username ON users(store_id, username);

-- Create medicines table
CREATE TABLE medicines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    barcode VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    batch_no VARCHAR(100) NOT NULL,
    manufacturer VARCHAR(255) NOT NULL,
    expiry_date DATE NOT NULL,
    purchase_date DATE NOT NULL,
    supplier VARCHAR(255) NOT NULL,
    unit_type VARCHAR(20) NOT NULL CHECK (unit_type IN ('TABLET', 'STRIP', 'BOX')),
    total_units INTEGER NOT NULL CHECK (total_units >= 0),
    unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price >= 0),
    location VARCHAR(100) NOT NULL
);

CREATE INDEX idx_medicine_store_barcode ON medicines(store_id, barcode);
CREATE INDEX idx_medicine_store_name ON medicines(store_id, name);
CREATE INDEX idx_medicine_expiry ON medicines(store_id, expiry_date);

-- Create bills table
CREATE TABLE bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    bill_number VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount >= 0),
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    UNIQUE(store_id, bill_number)
);

CREATE INDEX idx_bill_store_created ON bills(store_id, created_at);
CREATE INDEX idx_bill_number ON bills(store_id, bill_number);

-- Create bill_items table
CREATE TABLE bill_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_id UUID NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
    medicine_id UUID NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price >= 0),
    subtotal DECIMAL(10, 2) NOT NULL CHECK (subtotal >= 0)
);

-- Create stock_audits table
CREATE TABLE stock_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    medicine_id UUID NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
    change_type VARCHAR(20) NOT NULL CHECK (change_type IN ('SALE', 'PURCHASE', 'ADJUSTMENT')),
    quantity_changed INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_stock_audit_medicine ON stock_audits(medicine_id, created_at);
CREATE INDEX idx_stock_audit_type ON stock_audits(change_type, created_at);

