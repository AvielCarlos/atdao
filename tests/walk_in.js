/* Playwright for the other tests, as someone who has already come through the front door, so each test meets the page itself. Only tests/test_door.js meets the door. */
const { chromium } = require('playwright'), inside = () => { try { localStorage.setItem('atdao.door', '1'); } catch {} };
module.exports = { chromium: { launch: async o => { const b = await chromium.launch(o), fresh = b.newContext.bind(b); b.newContext = async x => { const c = await fresh(x); await c.addInitScript(inside); return c; }; b.newPage = async x => (await b.newContext(x)).newPage(); return b; } } };
