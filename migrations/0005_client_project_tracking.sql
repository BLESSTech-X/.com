PRAGMA foreign_keys = ON;
ALTER TABLE client_service_pages ADD COLUMN project_status TEXT NOT NULL DEFAULT 'in_production';
ALTER TABLE client_service_pages ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'not_applicable';
ALTER TABLE client_service_pages ADD COLUMN project_url TEXT NOT NULL DEFAULT '';
ALTER TABLE client_service_pages ADD COLUMN preview_image TEXT NOT NULL DEFAULT '';
ALTER TABLE client_service_pages ADD COLUMN discoverable_url TEXT NOT NULL DEFAULT '';
