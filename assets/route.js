/* "What do you need today?" on the home page: one tap puts the level that fits first, the easiest to step into follow.
   The page already holds the links, in the order for someone who hasn't answered. The chakras never move, only this list does.
   The answer stays in this tab and is forgotten when it closes. */
(() => {
const box = document.querySelector('.route'); if (!box) return; const ask = box.querySelector('.ask-need'); box.classList.add('live');      // the order shows once there is an answer
const list = box.querySelector('ol'), lead = box.querySelector('.says'), plain = lead.textContent, items = [...list.children], sect = id => document.getElementById(id), name = li => li.querySelector('a').textContent, id = li => li.dataset.id;
let need = null; try { need = sessionStorage.getItem('need'); } catch {}
const picks = [...box.querySelectorAll('.picks a:not(.out)')].map(a => { const b = document.createElement('button'); b.type = 'button'; b.textContent = a.textContent; b.dataset.id = a.dataset.id; b.style.cssText = a.style.cssText; a.replaceWith(b); b.onclick = () => { need = need === b.dataset.id ? null : b.dataset.id; try { need ? sessionStorage.setItem('need', need) : sessionStorage.removeItem('need'); } catch {} paint(); }; return b; });
const notes = new Map(items.map(li => { const p = document.createElement('p'), copy = sect(id(li)).querySelector('.copy'); p.className = 'on-route'; p.hidden = true; copy.insertBefore(p, copy.querySelector('.merk,.orbs,.up')); return [li, p]; }));
function paint() {
  const mine = items.find(li => id(li) === need), shut = mine?.classList.contains('shut'), order = mine && !shut ? [mine, ...items.filter(li => li !== mine)] : items;
  picks.forEach(b => b.setAttribute('aria-pressed', !!mine && b.dataset.id === need));
  lead.textContent = !mine ? plain : shut ? `${name(mine)} has nothing open yet, so start here:` : 'Your route, starting with that:';
  box.classList.toggle('answered', !!mine); document.documentElement.classList.toggle('routed', !!mine);      // one way onward at a time if (mine) ask.open = true;
  list.append(...order);
  order.forEach((li, i) => { const p = notes.get(li), next = order[i + 1]; p.hidden = !mine; p.textContent = `${i + 1} of ${order.length} on your route${next ? '. Next: ' : '.'}`; if (next) { const a = document.createElement('a'); a.href = '#' + id(next); a.textContent = name(next); p.append(a); } });
}
paint();
})();
