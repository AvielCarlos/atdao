/* What the sign-up service keeps, one statement at a time. No network addresses, devices or passwords. */
export const SCHEMA = [
  // agreed: the sentence they said yes to. code: their own way out, for the link in every email
  `CREATE TABLE IF NOT EXISTS person (id INTEGER PRIMARY KEY, list TEXT NOT NULL, email TEXT NOT NULL COLLATE NOCASE, answers TEXT NOT NULL DEFAULT '{}', agreed TEXT NOT NULL, at TEXT NOT NULL, code TEXT NOT NULL UNIQUE, UNIQUE (list, email))`,
  // random, one a day, deleted the next day
  `CREATE TABLE IF NOT EXISTS salt (day TEXT PRIMARY KEY, salt TEXT NOT NULL)`,
  // how many today, by a code that means nothing tomorrow
  `CREATE TABLE IF NOT EXISTS sent (day TEXT NOT NULL, net TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, net)) WITHOUT ROWID`,
];
