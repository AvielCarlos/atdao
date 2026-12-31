/* Draws assets/chakras/seven-chakra-shapes-petals-geometry.jpg from the lotus SVGs.
   Run after scripts/build.py:  node scripts/chart.js  (needs Playwright) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), C = JSON.parse(fs.readFileSync(R + '/src/chakras.json')).items;
const font = n => `data:font/woff2;base64,${fs.readFileSync(`${R}/assets/fonts/${n}.woff2`).toString('base64')}`;
const card = c => `<div style="--c:${c.hue}">${fs.readFileSync(`${R}/assets/chakras/${c.id}-chakra-${c.sanskrit.toLowerCase()}-${c.petals}-petals.svg`, 'utf8')}<h2>${c.name}</h2><i>${c.sanskrit}</i><p>${c.petals.toLocaleString('en')} petals<br>${c.shape}<br>${c.element}</p></div>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  await p.setContent(`<style>@font-face{font-family:M;src:url(${font('marcellus')})}@font-face{font-family:I;src:url(${font('instrument-sans')})}
*{margin:0;box-sizing:border-box}body{width:1600px;height:1000px;background:#120b1a;color:#f6f1ea;font:21px/1.4 I;padding:44px 40px;display:flex;flex-direction:column;justify-content:space-between;text-align:center}
h1{font:400 52px/1.1 M}.r{display:flex;justify-content:center;gap:26px}.r div{width:350px}svg{width:236px;height:236px;display:block;margin:auto}h2{font:400 30px/1.2 M;color:var(--c);margin-top:6px}i{color:#cfc6cf}p{margin-top:4px;font-size:20px;line-height:1.32}footer{color:#cfc6cf;font-size:19px}</style>
<h1>The seven chakras: petals, shapes and elements</h1><div class="r">${C.slice(0, 4).map(card).join('')}</div><div class="r">${C.slice(4).map(card).join('')}</div><footer>atdao.org/chakras</footer>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: R + '/assets/chakras/seven-chakra-shapes-petals-geometry.jpg', type: 'jpeg', quality: 86 });
  await b.close();
})();
