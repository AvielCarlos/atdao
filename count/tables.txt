-- One number for each thing on each day (UTC). Nothing here is about a person.
CREATE TABLE IF NOT EXISTS seen (day TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, what)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS total (day TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID;   -- how many counts a day has had, so a flood stops at a limit
