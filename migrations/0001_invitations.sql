PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS invitations (
  id TEXT PRIMARY KEY NOT NULL,
  guest_token TEXT NOT NULL UNIQUE,
  guest_name TEXT NOT NULL,
  party_size INTEGER NOT NULL DEFAULT 2 CHECK (party_size = 2),
  rsvp_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (rsvp_status IN ('pending', 'yes', 'no')),
  note TEXT,
  qr_token TEXT UNIQUE,
  rsvp_updated_at TEXT,
  checked_in_at TEXT,
  sheets_synced_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS invitations_guest_token_idx
  ON invitations (guest_token);

CREATE INDEX IF NOT EXISTS invitations_qr_token_idx
  ON invitations (qr_token);
