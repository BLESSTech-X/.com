PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS client_service_pages (
 id TEXT PRIMARY KEY,
 client_id TEXT NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
 service_key TEXT NOT NULL,
 title TEXT NOT NULL,
 icon TEXT NOT NULL DEFAULT '✨',
 description TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'active',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 UNIQUE(client_id,service_key)
);
CREATE INDEX IF NOT EXISTS idx_client_service_pages_client ON client_service_pages(client_id,updated_at DESC);
CREATE TABLE IF NOT EXISTS client_deliverables (
 id TEXT PRIMARY KEY,
 service_page_id TEXT NOT NULL REFERENCES client_service_pages(id) ON DELETE CASCADE,
 title TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 link_url TEXT NOT NULL DEFAULT '',
 file_url TEXT NOT NULL DEFAULT '',
 kind TEXT NOT NULL DEFAULT 'work',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_client_deliverables_page ON client_deliverables(service_page_id,created_at DESC);