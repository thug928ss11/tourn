CREATE TABLE IF NOT EXISTS profile_views (
  profile TEXT NOT NULL,
  session TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (profile, session)
);

CREATE TABLE IF NOT EXISTS view_rate_limits (
  key TEXT PRIMARY KEY,
  window_start BIGINT NOT NULL,
  attempts INTEGER NOT NULL
);
