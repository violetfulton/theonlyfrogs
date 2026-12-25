CREATE TABLE counter (id INTEGER PRIMARY KEY CHECK (id = 1), hits INTEGER NOT NULL);
INSERT INTO counter (id, hits) VALUES (1, 0);

CREATE TABLE guestbook (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  site TEXT,
  message TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX guestbook_shown ON guestbook (approved, id);

-- scrambled visitor codes for the "3 messages an hour" limit, wiped after a day
CREATE TABLE guestbook_limit (who TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX guestbook_limit_who ON guestbook_limit (who, at);
