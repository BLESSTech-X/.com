CREATE TABLE IF NOT EXISTS site_engagement (
  target_type TEXT NOT NULL CHECK (target_type IN ('article','service')),
  target_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('like','share')),
  visitor_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (target_type, target_id, action, visitor_hash)
);
CREATE INDEX IF NOT EXISTS idx_site_engagement_target
  ON site_engagement(target_type, target_id, action);