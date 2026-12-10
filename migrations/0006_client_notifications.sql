PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS client_notifications (
  id TEXT PRIMARY KEY,
  audience TEXT NOT NULL CHECK(audience IN ('staff','client')),
  recipient_id TEXT NOT NULL DEFAULT '',
  request_id TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  href TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  read_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_client_notifications_audience_unread
  ON client_notifications(audience,recipient_id,read_at,created_at DESC);
