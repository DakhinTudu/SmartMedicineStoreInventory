-- Add branding and contact fields to stores table
ALTER TABLE stores ADD COLUMN logo_url VARCHAR(500);
ALTER TABLE stores ADD COLUMN phone VARCHAR(20);
ALTER TABLE stores ADD COLUMN email VARCHAR(100);
ALTER TABLE stores ADD COLUMN primary_color VARCHAR(7) DEFAULT '#2563eb'; -- Default blue
ALTER TABLE stores ADD COLUMN secondary_color VARCHAR(7) DEFAULT '#1e40af'; -- Default dark blue
ALTER TABLE stores ADD COLUMN receiver_name VARCHAR(100); -- For UPI QR code display name

