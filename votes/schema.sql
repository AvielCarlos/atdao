-- What the vote service keeps. No names, accounts, email or network addresses.
CREATE TABLE IF NOT EXISTS salt (day TEXT PRIMARY KEY, salt TEXT NOT NULL);                       -- random, one a day, deleted the next day
CREATE TABLE IF NOT EXISTS idea (id INTEGER PRIMARY KEY, target TEXT NOT NULL, says TEXT NOT NULL, source TEXT NOT NULL DEFAULT '', day TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'new' CHECK (state IN ('new', 'open', 'closed')), now TEXT, now_truth REAL, truth REAL, because TEXT, now_because TEXT, sources TEXT, opened TEXT,
  rules INTEGER NOT NULL DEFAULT 1,   -- the version of the rules in organism/center.js it opened under, and keeps
  salt TEXT);                         -- random, made when it opens, deleted when it closes
CREATE UNIQUE INDEX IF NOT EXISTS one_open ON idea (target) WHERE state = 'open';                 -- one question at a time about each thing
CREATE INDEX IF NOT EXISTS by_state ON idea (state, day);
CREATE TABLE IF NOT EXISTS today (day TEXT NOT NULL, who TEXT NOT NULL, net TEXT NOT NULL, idea INTEGER NOT NULL, yes INTEGER NOT NULL, why TEXT NOT NULL DEFAULT '', PRIMARY KEY (day, who, idea)) WITHOUT ROWID;   -- today's votes, by a code that means nothing tomorrow
CREATE TABLE IF NOT EXISTS sent (day TEXT NOT NULL, net TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, net)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS tally (idea INTEGER NOT NULL, day TEXT NOT NULL, yes INTEGER NOT NULL, no INTEGER NOT NULL, PRIMARY KEY (idea, day)) WITHOUT ROWID;                          -- past days, as two numbers
CREATE TABLE IF NOT EXISTS seen (idea INTEGER NOT NULL, part TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (idea, part)) WITHOUT ROWID;                                          -- votes on one open question from each rough part of the internet, deleted when it closes
CREATE TABLE IF NOT EXISTS reason (idea INTEGER NOT NULL, yes INTEGER NOT NULL, why TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (idea, yes, why)) WITHOUT ROWID;                   -- past days' reasons, as numbers
