/* What the vote service accepts. perNet is devices on one network in a day. perPart is votes on one question, for as long as it is open, from one rough part of the internet:
   the first partHex letters of a code, so about a million addresses share each part and it points at nobody. Apart from worker.js, because Cloudflare refuses a worker that exports anything but its handlers. */
export const LIMITS = { body: 4000, says: 280, source: 300, perNet: 3, perPart: 3, partHex: 3, ideasPerNet: 5, ideasPerDay: 200, votesPerDay: 20000, waiting: 1000, keepDays: 90, openDays: 91 };
export const WHYS = ['truer', 'clearer', 'moves'];     // why someone chose a side: it is truer, it is clearer, or it moves them more
const LEVELS = ['giving-back', 'vitality', 'creative-works', 'connectome', 'eviva', 'ivive', 'aventi'], PARTS = ['', '/c', '/w0', '/w1', '/w2', '/t0', '/t1', '/t2'];
export const TARGETS = new Set(LEVELS.flatMap(l => PARTS.map(p => l + p)));
