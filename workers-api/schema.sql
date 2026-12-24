-- ============================================================================
-- ACCEPT 寺 · 三十三重天 — Cloudflare D1 / SQLite Unified Schema
-- Supports: Three-Layer Identity (Auth -> Custom Profile -> Per-Post Anon Mask),
-- Two-Level Forum Discussions, Reports, and 68-Sanctuary Incense/Merit/Vows.
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  short_code TEXT NOT NULL,
  avatar_preset TEXT NOT NULL DEFAULT 'scholar-gold',
  research_area TEXT NOT NULL DEFAULT '',
  stage_badge TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  show_github_badge INTEGER NOT NULL DEFAULT 1,
  is_admin INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS identities (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  subject TEXT NOT NULL,
  provider_login TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE(provider, subject),
  UNIQUE(user_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_identities_user ON identities(user_id);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS oauth_states (
  state TEXT PRIMARY KEY,
  code_challenge TEXT NOT NULL DEFAULT '',
  return_to TEXT NOT NULL DEFAULT '',
  loopback_port INTEGER,
  link_user_id TEXT,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS loopback_tickets (
  ticket TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_challenge TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES users(id),
  shrine_id TEXT,
  category_kind TEXT NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  tags_json TEXT NOT NULL DEFAULT '[]',
  attachment_json TEXT,
  is_anonymous INTEGER NOT NULL DEFAULT 0,
  reply_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);

-- Cursor pagination indexes (strictly avoid OFFSET scans on Cloudflare D1!)
CREATE INDEX IF NOT EXISTS idx_posts_feed ON posts(status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_posts_shrine ON posts(status, shrine_id, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS replies (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id),
  root_reply_id TEXT,
  reply_to_id TEXT,
  reply_to_name TEXT,
  body TEXT NOT NULL,
  is_anonymous INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_replies_post ON replies(post_id, status, created_at ASC, id ASC);

CREATE TABLE IF NOT EXISTS post_masks (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alias_label TEXT NOT NULL,
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT,
  reporter_ip TEXT NOT NULL DEFAULT '',
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_target ON reports(target_type, target_id);

-- Temple Unified Business Tables (Idempotent Merit Batches + 68 Shrines)
CREATE TABLE IF NOT EXISTS temple_counters (
  shrine_id TEXT PRIMARY KEY,
  incense_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS temple_meta (
  key TEXT PRIMARY KEY,
  int_val INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS merit_batches (
  batch_id TEXT PRIMARY KEY,
  delta INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS temple_wishes (
  id TEXT PRIMARY KEY,
  shrine_id TEXT NOT NULL,
  shrine_name TEXT NOT NULL,
  tier TEXT NOT NULL,
  paper_code TEXT NOT NULL,
  wish TEXT NOT NULL,
  author_tag TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wishes_created ON temple_wishes(created_at DESC);

CREATE TABLE IF NOT EXISTS temple_vows (
  id TEXT PRIMARY KEY,
  shrine_id TEXT,
  shrine_name TEXT NOT NULL,
  paper_code TEXT NOT NULL,
  score_path TEXT NOT NULL,
  message TEXT NOT NULL,
  author_tag TEXT NOT NULL,
  blessings INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vows_created ON temple_vows(created_at DESC);
