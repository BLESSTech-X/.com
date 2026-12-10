ALTER TABLE client_accounts ADD COLUMN avatar_url TEXT NOT NULL DEFAULT '';
ALTER TABLE client_requests ADD COLUMN service_id TEXT NOT NULL DEFAULT '';
ALTER TABLE client_requests ADD COLUMN service_name TEXT NOT NULL DEFAULT '';
ALTER TABLE client_requests ADD COLUMN service_image TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS client_request_messages (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES client_requests(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK(sender_role IN ('client','staff')),
  sender_name TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_client_request_messages_request ON client_request_messages(request_id, created_at ASC);
