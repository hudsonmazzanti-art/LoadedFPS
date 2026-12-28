// The house book: every item and combo ever found, dark shapes for the rest. Also the compact item grid of the pause screen.
import { charmInfo, CHARMS, TIERS } from '../charms.js';
import { charmSVG } from './charmart.js';
import { parts } from '../items/index.js';
import { HEROES, HERO_IDS } from '../heroes/index.js';
import { $, $$, SPRING, anim, el, esc } from './dom.js';
import { I } from './icons.js';
// the same badge with everything on it in ink
const dark = id => { const s = charmSVG(id), i = s.indexOf('<g '); return s.slice(0, i) + s.slice(i).replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#211510"'); }, art = (id, ok) => ok ? charmSVG(id) : dark(id);
const lock = id => `<i class="bk-n">${dark(id)}</i>`;

/** badges to tap; the text of the tapped one shows on top. d: { ids, combos: [{ name, desc, ids }] } */
export function itemGrid(ctx, d) {
  const n = el(`<div class="pz-items"><div class="pz-tip" aria-live="polite"></div>${d.combos.length ? `<div class="pz-co">${d.combos.map((c, i) => `<button type="button" data-c="${i}">${c.ids.map(charmSVG).join('')}<b>${esc(c.name)}</b></button>`).join('')}</div>` : ''}<div class="pz-gr">${d.ids.map(id => `<button type="button" data-i="${id}" aria-label="${esc(charmInfo(id).name)}">${charmSVG(id)}</button>`).join('')}</div></div>`), tip = $(n, '.pz-tip');
  const show = b => { $$(n, 'button').forEach(x => x.classList.toggle('on', x === b)); const c = b.dataset.c != null ? d.combos[b.dataset.c] : charmInfo(b.dataset.i); tip.innerHTML = `<b>${esc(c.name)}</b><span>${esc(c.desc)}</span>`; };
  $$(n, 'button').forEach(b => b.onclick = () => { ctx.play('ui_tap'); show(b); }); const f = $(n, '.pz-gr button:last-child'); if (f) show(f); return n;
}

/** d: { hero, book: { items, combos }, items: [id], combos: [{ id, name, desc, need: [[id]] }], on: { back } } */
export function book(ctx, d) {
  const on = d.on || {}, G = d.book, ni = d.items.filter(i => G.items[i]).length, nc = d.combos.filter(c => G.combos[c.id]).length; let tab = ctx.mem.book || 'items';
  const n = el(`<div class="screen book" role="dialog" aria-label="House book"><header class="s-head"><button type="button" class="btn icon back" aria-label="Back">${I.back}</button><h1>House book</h1></header>
    <div class="tabs" role="tablist"><button type="button" role="tab" data-t="items">Items <small class="num">${ni}/${d.items.length}</small></button><button type="button" role="tab" data-t="combos">Combos <small class="num">${nc}/${d.combos.length}</small></button></div>
    <div class="bk-tip"></div><div class="s-scroll bk-scroll"></div></div>`), body = $(n, '.bk-scroll'), tip = $(n, '.bk-tip');
  const say = id => { const c = charmInfo(id), h = CHARMS[id].hero, ok = G.items[id]; tip.innerHTML = `<i class="${ok ? '' : 'bk-n'}">${art(id, ok)}</i><p><b>${ok ? esc(c.name) : 'Not found yet'}</b><span>${ok ? esc(c.desc) : `A ${TIERS[c.tier].name.toLowerCase()} item${h ? ' only for ' + esc(HEROES[h].name) : ''}. Pick it up once to see what it does`}</span></p>`; };
  const cell = id => `<button type="button" data-i="${id}" class="${G.items[id] ? '' : 'bk-n'}" aria-label="${G.items[id] ? esc(charmInfo(id).name) : 'Not found yet'}">${art(id, G.items[id])}</button>`, by = (a, b) => CHARMS[a].tier - CHARMS[b].tier;
  function draw() {
    ctx.mem.book = tab; $$(n, '[role=tab]').forEach(b => { b.classList.toggle('on', b.dataset.t === tab); b.setAttribute('aria-selected', b.dataset.t === tab); }); body.scrollTop = 0; tip.hidden = tab !== 'items';
    if (tab === 'items') { const all = d.items.filter(i => !CHARMS[i].hero).sort(by); body.innerHTML = `<div class="bk-g">${all.map(cell).join('')}</div>` + HERO_IDS.map(h => { const L = d.items.filter(i => CHARMS[i].hero === h).sort(by); return L.length ? `<h2>Only for ${esc(HEROES[h].name)}</h2><div class="bk-g">${L.map(cell).join('')}</div>` : ''; }).join('');
      const pick = b => { $$(body, 'button').forEach(x => x.classList.toggle('on', x === b)); say(b.dataset.i); }; $$(body, 'button').forEach(b => b.onclick = () => { ctx.play('ui_tap'); pick(b); }); pick($(body, 'button:not(.bk-n)') || $(body, 'button')); }
    else body.innerHTML = `<div class="bk-c">${[...d.combos].sort((a, b) => (G.combos[b.id] || 0) - (G.combos[a.id] || 0)).map(c => { const ok = G.combos[c.id], ic = parts(c, k => G.items[k]).map((i, n) => i ? `<i>${charmSVG(i)}</i>` : lock(c.form ? c.of.filter(k => !G.items[k])[n] || c.of[n] : c.need[n][0])), half = ic.every(x => !x.includes('bk-n')); return `<article class="${ok ? 'ok' : ''}"><div>${ic.join('<em>+</em>')}</div><p><b>${ok ? esc(c.name) : c.form ? 'A secret change' : 'A secret combo'}</b><span>${ok ? esc(c.desc) : half ? 'You know the parts. Hold them together' : 'Something is missing'}</span></p></article>`; }).join('')}</div>`;
  }
  $$(n, '[role=tab]').forEach(b => b.onclick = () => { if (tab === b.dataset.t) return; tab = b.dataset.t; ctx.play('card_flip'); draw(); }); $(n, '.back').onclick = () => { ctx.play('ui_back'); on.back?.(); }; draw();
  ctx.mount(n, e => { if (e.key === 'Escape' && !e.repeat) { $(n, '.back').click(); return true; } if (e.key === 'Tab') return false; const k = { ArrowDown: 120, ArrowUp: -120, PageDown: 400, PageUp: -400 }[e.key]; if (k) { body.scrollBy(0, k); return true; } if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { $(n, '[role=tab]:not(.on)').click(); return true; } return false; }); ctx.focus($(n, '.back'));
  anim(body, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380, { easing: SPRING });
}
