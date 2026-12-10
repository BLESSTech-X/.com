ALTER TABLE records ADD COLUMN customer_id TEXT NOT NULL DEFAULT '';
ALTER TABLE client_accounts ADD COLUMN customer_id TEXT NOT NULL DEFAULT '';

-- Existing CRM customer records are already the safest available room identities.
-- Keep each existing record's ID as its canonical customer ID; do not auto-merge
-- portal accounts or other records based on contact details.
UPDATE records
SET customer_id = id
WHERE collection = 'clients' AND customer_id = '';

CREATE INDEX IF NOT EXISTS idx_records_customer_id ON records(customer_id);
CREATE INDEX IF NOT EXISTS idx_client_accounts_customer_id ON client_accounts(customer_id);
