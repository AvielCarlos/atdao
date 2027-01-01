/* What the vote service accepts. Apart from worker.js, because Cloudflare refuses a worker that exports anything but its handlers. */
export const LIMITS = { body: 4000, says: 280, source: 300, perNet: 3, ideasPerNet: 5, ideasPerDay: 200, votesPerDay: 20000, waiting: 1000, keepDays: 90 };
const LEVELS = ['giving-back', 'vitality', 'creative-works', 'connectome', 'eviva', 'ivive', 'aventi'], PARTS = ['', '/c', '/w0', '/w1', '/w2', '/t0', '/t1', '/t2'];
export const TARGETS = new Set(LEVELS.flatMap(l => PARTS.map(p => l + p)));
