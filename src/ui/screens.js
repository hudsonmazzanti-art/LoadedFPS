import { itemGrid } from './book.js';
// Title, shop, settings, how to play, pause and results.
import { WEAPONS, SKINS, RARITY, COMPS, compCost, DIP_COST, SYMBOLS, SYMBOL_IDS } from '../config.js';
import { evalHand } from '../cards.js';
import { el, $, $$, fmt, mult, anim, roll, wait, esc, calm, bulbs, SPRING, OUT, IN } from './dom.js';
import { I, COMP_IC } from './icons.js';
import { logoSVG } from './logo.js';
import { miniSVG } from './cardart.js';
import { gunSVG } from './gunart.js';
import { putSyms } from './sym.js';
import { chipGuy, bossArt, star } from './mascot.js';
import { HEROES, weaponsOf } from '../heroes/index.js';
import { compOpen, jobFor, nextUnlock, perkCost, perkOpen, rankBar, rankFor, weaponOpen } from '../progress.js';
import { heroPic } from './heroart.js';
import { progStrip, runStrip } from './career.js';

const pill = (n, cls = '') => `<span class="pill ${cls}">${I.chip}<b class="num">${fmt(n)}</b></span>`;
const head = (title, extra = '') => `<header class="s-head"><button type="button" class="btn icon back" aria-label="Back">${I.back}</button><h1>${title}</h1>${extra}</header>`;
const tap = (ctx, n, fn, snd = 'ui_tap') => { n.onclick = () => { if (snd) ctx.play(snd); fn(); }; };
const isBack = e => e.key === 'Escape' || e.key === 'Backspace';

// ---------------------------------------------------------------- title
export function title(ctx, d) {
  const on = d.on || {}, b = d.best || {}, H = HEROES[d.hero] || HEROES.lucky;
  const n = el(`<div class="screen title" role="dialog" aria-label="Loaded"><div class="t-sun"><div class="ts-ring"></div><div class="ts-rays"></div></div>
    <div class="t-bank">${pill(d.bank)}</div>
    <div class="t-main"><div class="t-logo">${logoSVG()}</div>
      <nav class="t-menu"><button type="button" class="btn play">${bulbs(26, 8)}<span>Play</span></button>
        <button type="button" class="btn t-who" style="--c:${H.color}" aria-label="Playing as ${esc(H.name)}. Change character"><span class="tw-p">${heroPic(H.id)}</span><span class="tw-t"><b>${esc(H.name)}</b><small>${esc(H.game)}, rank ${d.rank || 1}${d.stake ? `, stake ${d.stake}` : ''}</small></span><span class="tw-c">Change</span></button>
        <div class="t-row"><button type="button" class="btn t-shop">Shop</button><button type="button" class="btn t-jobs">Jobs</button><button type="button" class="btn t-book">Book</button><button type="button" class="btn icon t-how ${d.first ? 'new' : ''}" aria-label="How to play">${I.how}</button><button type="button" class="btn icon t-set" aria-label="Settings">${I.gear}</button></div>
        <p class="t-best">${b.wave ? `Best run: wave ${b.wave} of 25, ${fmt(b.pot)} chips` : 'Play money only. Chips can’t be bought'}</p></nav></div></div>`);
  tap(ctx, $(n, '.play'), () => on.play?.(), 'reel_stop'); tap(ctx, $(n, '.t-shop'), () => on.shop?.()); tap(ctx, $(n, '.t-how'), () => on.how?.()); tap(ctx, $(n, '.t-who'), () => on.heroes?.()); tap(ctx, $(n, '.t-jobs'), () => on.jobs?.()); tap(ctx, $(n, '.t-set'), () => on.settings?.()); tap(ctx, $(n, '.t-book'), () => on.book?.(), 'card_flip');
  ctx.mount(n, e => arrows(n, e)); ctx.focus($(n, '.play'));
  anim($(n, '.t-sun'), [{ transform: 'scale(.55)' }, { transform: 'none' }], 760); anim($(n, '.t-logo'), [{ transform: 'scale(.6) rotate(-10deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 640, { easing: SPRING, delay: 90, fill: 'backwards' });
  $$(n, '.t-menu .btn').forEach((x, i) => anim(x, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 480, { easing: SPRING, delay: 240 + i * 60, fill: 'backwards' }));
}
// Arrow keys walk through the enabled buttons of a screen.
function arrows(n, e) {
  const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!dir || document.activeElement?.type === 'range') return false;
  const f = $$(n, 'button:not(:disabled),input').filter(x => x.offsetParent); if (!f.length) return false; const i = f.indexOf(document.activeElement); f[(i + dir + f.length) % f.length].focus(); return true;
}

// ---------------------------------------------------------------- shop
// printed versions of the rarity inks
const FADED = { common: '#d3b98a', rare: '#3d948c', epic: '#e08a8c', legendary: '#e2ad45' };
const caps = [[62, 62, 'rare'], [96, 58, 'common'], [128, 66, 'epic'], [46, 90, 'common'], [79, 87, 'legendary'], [112, 90, 'common'], [144, 92, 'rare'], [62, 114, 'common'], [96, 116, 'rare'], [130, 115, 'common']];
const capsule = (x, y, c, r = 16, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M${-r} 0A${r} ${r} 0 01${r} 0z" fill="${c}"/><path d="M${-r} 0A${r} ${r} 0 00${r} 0z" fill="#f3e3bf"/><rect x="${-r}" y="-1.800" width="${r * 2}" height="3.600" fill="#211510"/><path d="M${-r * .6} ${-r * .3}a${r * .7} ${r * .7} 0 01${r * .45} ${-r * .45}" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
const machineSVG = () => `<svg class="cap-m" viewBox="-4 -4 198 276" aria-hidden="true"><g stroke="#211510" stroke-width="4" stroke-linejoin="round"><path d="M30 250h130l8 14H22z" fill="#211510"/><path d="M36 138h118l10 114H26z" fill="#c4412f"/><path d="M95 138h59l10 114H95z" fill="#a83225"/><circle cx="95" cy="82" r="68" fill="#f3e3bf"/><circle cx="95" cy="82" r="61" fill="#23605d"/><g class="cap-g">${caps.map(([x, y, r], i) => capsule(x, y, FADED[r], 16, i * 47)).join('')}</g><path d="M50 56a52 52 0 0126-22" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".55"/>
  <path d="M28 128h134v16q0 6-6 6H34q-6 0-6-6z" fill="#e2ad45"/><path d="M62 18q0-14 33-14t33 14l4 8H58z" fill="#e2ad45"/><circle cx="95" cy="8" r="7" fill="#c4412f"/><circle cx="95" cy="182" r="24" fill="#e2ad45"/><circle cx="95" cy="182" r="18" fill="#211510"/><g class="cap-k"><rect x="73" y="176" width="44" height="12" rx="6" fill="#f3e3bf"/></g><path d="M66 218h58v32H66z" fill="#211510"/><path d="M66 218h58v8H66z" fill="#e2ad45"/></g></svg>`;
export function shop(ctx, d0) {
  let d = d0, tab = ctx.mem.tab || 'guns', gun = d.save.weapon, skin = d.save.skin, busy = false; const on = d.on || {}, hero = d.save.hero || 'lucky', TABS = ['guns', 'perks', 'comps', 'skins'];
  const n = el(`<div class="screen shop" role="dialog" aria-label="Shop">${head('Shop', pill(d.bank, 'bank'))}
    <div class="tabs" role="tablist">${[['guns', hero === 'lucky' ? 'Guns' : 'Gear'], ['perks', 'Upgrades'], ['comps', 'Comps'], ['skins', 'Skins']].map(([k, t]) => `<button type="button" role="tab" data-t="${k}">${t}</button>`).join('')}</div>
    <div class="s-body"><section class="stage"><div class="st-rays"></div><div id="gun-preview"></div><div class="st-fall"></div><div class="st-cap"><b></b><span></span></div></section><section class="s-list"></section></div>
    <p class="s-note">Chips are play money. They can’t be bought.</p></div>`);
  const list = $(n, '.s-list'), bank = $(n, '.bank .num'); let shown = d.bank;
  const setBank = () => { if (shown !== d.bank) { roll(bank, shown, d.bank, 500); shown = d.bank; } };
  const take = nd => { if (!nd) return false; d = { ...d, ...nd, on }; if (nd.save) d.save = nd.save; setBank(); return true; };
  const preview = () => {
    const g = tab === 'skins' ? d.save.weapon : gun, s = tab === 'skins' ? skin : d.save.skin; $(n, '.st-fall').innerHTML = gunSVG(g, s);
    $(n, '.st-cap b').textContent = tab === 'skins' ? SKINS[s].name : WEAPONS[g].name; $(n, '.st-cap span').textContent = tab === 'skins' ? RARITY[SKINS[s].rarity].name : WEAPONS[g].kind; on.preview?.(g, s);
  };
  const fail = b => { ctx.play('deny'); anim(b, [0, -7, 7, -5, 5, 0].map(x => ({ transform: `translateX(${x}px)` })), 300, { easing: 'linear' }); };
  const max = { dmg: 150, rpm: 840, mag: 36, range: 140 };
  function guns() {
    const w = WEAPONS[gun], own = d.save.weapons[gun], eq = d.save.weapon === gun, open = weaponOpen(d.save, gun), short = !own && open && d.bank < w.price, tot = w.dmg * w.pellets;
    const bar = (l, v, t) => `<div class="stat"><span>${l}</span><div class="bar"><i class="fill" style="transform:scaleX(${Math.max(.04, Math.min(1, v)).toFixed(3)})"></i></div><b class="num">${t}</b></div>`;
    list.innerHTML = `<div class="g-info"><p>${esc(w.desc)}</p><div class="stats">${bar('Damage', Math.sqrt(tot / max.dmg), w.pellets > 1 ? `${w.dmg}×${w.pellets}` : w.dmg)}${bar('Fire rate', Math.sqrt(w.rpm / max.rpm), w.rpm)}${bar('Magazine', w.melee && !w.mag ? 1 : Math.sqrt(w.mag / max.mag), w.melee && !w.mag ? 'Endless' : w.mag)}${bar('Range', w.range / max.range, w.range + ' m')}</div></div>
      <div class="tiles guns" role="group" aria-label="Guns">${weaponsOf(hero).map(id => { const o = d.save.weapons[id], e = d.save.weapon === id, op = weaponOpen(d.save, id); return `<button type="button" class="tile ${id === gun ? 'sel' : ''} ${o ? 'own' : op ? '' : 'shut'}" data-id="${id}" aria-pressed="${id === gun}">${gunSVG(id, d.save.skin)}<b>${WEAPONS[id].name}</b><span class="${e ? 'eq' : ''}">${e ? 'Equipped' : o ? 'Owned' : op ? `${I.chip}${fmt(WEAPONS[id].price)}` : `${I.lock}Rank ${rankFor(hero, 'weapon', id)}`}</span></button>`; }).join('')}</div>
      <button type="button" class="btn go act" ${eq || !open ? 'disabled' : ''}><span>${eq ? 'Equipped' : own ? 'Equip' : open ? `Buy for ${fmt(w.price)}` : `Opens at rank ${rankFor(hero, 'weapon', gun)}`}</span></button>${short ? `<p class="need">${fmt(w.price - d.bank)} chips to go</p>` : '<p class="need"></p>'}`;
    $$(list, '.tile').forEach(t => t.onclick = () => { if (gun !== t.dataset.id) { gun = t.dataset.id; ctx.play('reel_stop', { vol: .6 }); draw(t.dataset.id); preview(); popStage(); } });
    const a = $(list, '.act'); a.classList.toggle('short', short);
    a.onclick = () => {
      if (d.save.weapons[gun]) { take(on.equipWeapon?.(gun)); d.save = { ...d.save, weapon: gun }; ctx.play('ui_tap'); draw('act'); return; }
      if (d.bank < WEAPONS[gun].price) return fail(a); const r = on.buyWeapon?.(gun); if (!take(r)) return fail(a); ctx.play('buy'); draw('act'); burst($(list, '.tile.sel'));
    };
  }
  const pips = (l, m) => `<div class="pips" aria-label="Level ${l} of ${m}">${Array.from({ length: m }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div>`;
  function perks() {
    const D = HEROES[hero], h = d.save.heroes?.[hero] || { xp: 0, perks: {} }, b = rankBar(h.xp), nx = nextUnlock(d.save, hero);
    list.innerHTML = `<div class="p-who" style="--c:${D.color}">${heroPic(hero)}<div><b>${esc(D.name)}</b><div class="hc-r"><span>Rank ${b.rank}</span><span class="pbar"><i style="transform:scaleX(${b.frac.toFixed(3)})"></i></span><span class="num">${b.max ? 'Top' : `${b.into}/${b.need}`}</span></div><p>${nx ? `Rank ${nx.rank}. ${esc(nx.text)}` : 'Everything unlocked'}</p></div></div><div class="comps perks">${Object.entries(D.perks || {}).map(([id, c]) => { const l = h.perks[id] | 0, m = l >= c.max, op = perkOpen(d.save, hero, id), cost = perkCost(c, l); return `<div class="comp ${op ? '' : 'shut'}"><div class="c-t"><b>${esc(c.name)}</b><span>${esc(c.desc)}</span>${pips(l, c.max)}</div><button type="button" class="btn sm go ${op && !m && d.bank < cost ? 'short' : ''}" data-id="${id}" ${m || !op ? 'disabled' : ''} aria-label="${m ? `${c.name}, maxed` : op ? `Upgrade ${c.name} for ${cost} chips` : `${c.name}, opens at rank ${rankFor(hero, 'perk', id)}`}"><span class="num">${m ? 'Max' : op ? fmt(cost) : `Rank ${rankFor(hero, 'perk', id)}`}</span></button></div>`; }).join('')}</div>`;
    $$(list, '.btn').forEach(x => x.onclick = () => { const id = x.dataset.id; if (d.bank < perkCost(D.perks[id], h.perks[id] | 0) || !take(on.buyPerk?.(id))) return fail(x); ctx.play('buy', { pitch: 1 + (h.perks[id] | 0) * .06 }); draw(id); burst($(list, `.btn[data-id="${id}"]`).closest('.comp').querySelector('.pips .on:last-of-type')); });
  }
  function comps() {
    list.innerHTML = `<div class="comps">${Object.keys(COMPS).filter(id => !COMPS[id].hero || COMPS[id].hero === hero).sort((a, b) => compOpen(d.save, b) - compOpen(d.save, a)).map(id => { if (!compOpen(d.save, id)) { const j = jobFor('comp', id); return `<div class="comp shut"><div class="c-ic">${I.lock}</div><div class="c-t"><b>${esc(COMPS[id].name)}</b><span>${esc(COMPS[id].desc)}</span><span class="c-j">To open it: ${esc(j.desc)}</span></div></div>`; } const c = COMPS[id], l = d.save.comps[id] | 0, m = l >= c.max, cost = compCost(id, l); return `<div class="comp"><div class="c-ic">${I[COMP_IC[id]]}</div><div class="c-t"><b>${esc(c.name)}</b><span>${esc(c.desc)}</span>${pips(l, c.max)}</div><button type="button" class="btn sm go ${!m && d.bank < cost ? 'short' : ''}" data-id="${id}" ${m ? 'disabled' : ''} aria-label="${m ? `${c.name}, maxed` : `Upgrade ${c.name} for ${cost} chips`}"><span class="num">${m ? 'Max' : fmt(cost)}</span></button></div>`; }).join('')}</div>`;
    $$(list, '.btn').forEach(b => b.onclick = () => { const id = b.dataset.id; if (d.bank < compCost(id, d.save.comps[id] | 0)) return fail(b); if (!take(on.buyComp?.(id))) return fail(b); ctx.play('buy', { pitch: 1 + (d.save.comps[id] | 0) * .06 }); draw(id); burst($(list, `.btn[data-id="${id}"]`).closest('.comp').querySelector('.pips .on:last-of-type') || b); });
  }
  function skins() {
    const own = d.save.skins[skin], eq = d.save.skin === skin;
    list.innerHTML = `<div class="dip"><div class="dip-m">${machineSVG()}</div><div class="dip-t"><h2>Lucky dip</h2><p>One capsule, one gun skin. A skin you already own pays chips back.</p><ul class="odds" aria-label="Odds">${Object.keys(RARITY).map(k => `<li><i style="background:${FADED[k]}"></i><span>${RARITY[k].name}</span><b class="num">${Math.round(RARITY[k].odds * 100)}%</b></li>`).join('')}</ul><button type="button" class="btn go dipb ${d.bank < DIP_COST ? 'short' : ''}"><span>Dip for ${fmt(DIP_COST)}</span></button></div></div>
      <div class="tiles skins" role="group" aria-label="Skins">${Object.keys(SKINS).map(id => { const s = SKINS[id], o = d.save.skins[id], e = d.save.skin === id; return `<button type="button" class="tile ${id === skin ? 'sel' : ''} ${o ? 'own' : 'lock'}" data-id="${id}" style="--r:${FADED[s.rarity]}" aria-pressed="${e}">${gunSVG(d.save.weapon, id)}<b>${esc(s.name)}</b><span class="${e ? 'eq' : ''}">${e ? 'Equipped' : o ? 'Tap to equip' : I.lock + 'In the dip'}</span></button>`; }).join('')}</div>`;
    $$(list, '.tile').forEach(t => t.onclick = () => { skin = t.dataset.id; if (d.save.skins[skin]) { take(on.equipSkin?.(skin)); d.save = { ...d.save, skin }; ctx.play('reel_stop', { vol: .6 }); } else ctx.play('ui_tap'); draw(skin); preview(); popStage(); });
    $(list, '.dipb').onclick = e => dip(e.currentTarget);
  }
  async function dip(b) {
    if (busy) return; if (d.bank < DIP_COST) return fail(b); const r = on.dip?.(); if (!r) return fail(b); busy = true;
    const s = SKINS[r.result], R = RARITY[s.rarity]; shown = d.bank; take(r.data); ctx.play('dip_open');
    anim($(list, '.cap-k'), [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], 600, { easing: 'ease-in-out' }); anim($(list, '.dip-m'), [0, -3, 3, -3, 2, 0].map(x => ({ transform: `rotate(${x}deg)` })), 600);
    const o = el(`<div class="reveal ${s.rarity}" style="--r:${FADED[s.rarity]}" role="dialog" aria-label="Lucky dip result"><div class="rv-rays"></div><div class="rv-in"><div class="rv-stage"><svg class="rv-cap" viewBox="-60 -60 120 120"><g class="top"><path d="M-46 0A46 46 0 0146 0z" fill="${FADED[s.rarity]}"/><path d="M-30-14a32 32 0 0116-17" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/><rect x="-46" y="-4" width="92" height="6" fill="#211510"/></g><g class="bot"><path d="M-46 0A46 46 0 0046 0z" fill="#f3e3bf"/><rect x="-46" y="-1" width="92" height="6" fill="#211510"/></g></svg><div class="rv-gun">${gunSVG(d.save.weapon, r.result)}</div></div><div class="rv-t"><em>${R.name}</em><h2>${esc(s.name)}</h2><p>${r.dupe ? `You already own this one. ${fmt(r.refund)} chips back` : 'New skin'}</p></div><div class="rv-b">${r.dupe ? '' : '<button type="button" class="btn go rv-eq"><span>Equip now</span></button>'}<button type="button" class="btn wine rv-ok">${r.dupe ? 'Close' : 'Keep for later'}</button></div></div></div>`);
    await wait(calm() ? 100 : 560); if (!n.isConnected) return; n.append(o); $$(o, '.rv-t,.rv-b').forEach(x => x.style.visibility = 'hidden');
    const cap = $(o, '.rv-cap'), g = $(o, '.rv-gun'), f = calm() ? .1 : 1; g.style.opacity = 0; $(o, '.rv-rays').style.opacity = 0;
    anim(cap, [{ transform: 'translateY(-70vh) rotate(-200deg)' }, { transform: 'translateY(0) rotate(0)', offset: .6, easing: 'ease-out' }, { transform: 'translateY(-14%)', offset: .78, easing: 'ease-in' }, { transform: 'none' }], 620, { easing: 'cubic-bezier(.5,0,1,.6)' });
    await wait(700 * f); anim(cap, [0, -10, 10, -12, 12, -6, 0].map(x => ({ transform: `rotate(${x}deg)` })), 380, { easing: 'linear' }); await wait(400 * f); if (!o.isConnected) return;
    ctx.play(s.rarity === 'legendary' ? 'dip_legend' : 'dip_reveal'); $(o, '.rv-rays').style.opacity = ''; g.style.opacity = 1; cap.style.opacity = 0;
    anim($(o, '.rv-rays'), [{ opacity: 0 }, { opacity: 1 }], 260); anim(cap, [{ opacity: 1 }, { opacity: 0 }], 320); anim($(o, '.top'), [{ transform: 'none' }, { transform: 'translateY(-70px) rotate(-40deg)' }], 320); anim($(o, '.bot'), [{ transform: 'none' }, { transform: 'translateY(60px) rotate(20deg)' }], 320);
    anim(g, [{ transform: 'scale(.2) rotate(-25deg)' }, { transform: 'none' }], 560, { easing: SPRING }); $$(o, '.rv-t,.rv-b').forEach((x, i) => { x.style.visibility = ''; anim(x, [{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380, { easing: SPRING, delay: 120 + i * 110, fill: 'backwards' }); });
    skin = r.result; const done = eq => { ctx.play('ui_tap'); if (eq) { take(on.equipSkin?.(skin)); d.save = { ...d.save, skin }; } else if (!d.save.skins[skin]) skin = d.save.skin; o.remove(); busy = false; draw('dip'); preview(); };
    n._rv = () => done(false); $(o, '.rv-ok').onclick = () => done(false); const q = $(o, '.rv-eq'); if (q) q.onclick = () => done(true); ctx.focus(q || $(o, '.rv-ok'));
  }
  const burst = t => { if (!t) return; anim(t, [{ transform: 'scale(1.16)' }, { transform: 'none' }], 380, { easing: SPRING }); };
  const popStage = () => anim($(n, '.st-fall'), [{ transform: 'translateX(-14%) rotate(-6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380, { easing: SPRING });
  function draw(focus) {
    const top = list.scrollTop, had = n.contains(document.activeElement); n.dataset.tab = tab; $$(n, '.tabs button').forEach(b => { b.setAttribute('aria-selected', b.dataset.t === tab); b.tabIndex = b.dataset.t === tab ? 0 : -1; });
    ({ guns, perks, comps, skins })[tab](); list.scrollTop = focus ? top : 0;
    if (focus && had) (focus === 'act' ? $(list, '.act:not(:disabled)') || $(list, '.tile.sel') : focus === 'dip' ? $(list, '.dipb') : $(list, `button[data-id="${focus}"]:not(:disabled)`))?.focus({ preventScroll: true });
  }
  const go = t => { if (tab === t || busy) return; tab = ctx.mem.tab = t; ctx.play('ui_tap'); draw(); preview(); anim(list, [{ transform: 'translateX(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); };
  $$(n, '.tabs button').forEach(b => b.onclick = () => go(b.dataset.t)); tap(ctx, $(n, '.back'), () => on.back?.(), 'ui_back');
  ctx.mount(n, e => {
    if (isBack(e)) { if ($(n, '.reveal')) { if (n._rv && $(n, '.reveal .rv-b').style.visibility !== 'hidden') n._rv(); } else if (!busy) $(n, '.back').click(); return true; }
    const rv = $(n, '.reveal'); if (rv) return e.key === 'Tab' ? false : arrows(rv, e);
    const T = TABS; if (document.activeElement?.getAttribute('role') === 'tab' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { go(T[(T.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : 3)) % 4]); $(n, `.tabs [data-t=${tab}]`).focus(); return true; }
    if (e.key >= '1' && e.key <= '4') { go(T[+e.key - 1]); return true; } return arrows(n, e);
  });
  draw(); preview(); ctx.focus($(n, '.tabs [aria-selected=true]'));
}

// ---------------------------------------------------------------- settings
const pct = v => Math.round(v * 100) + '%';
const SET = [
  ['Sound', [['sfx', 'Effects', 'range', 0, 1, .05, pct], ['music', 'Music', 'range', 0, 1, .05, pct]]],
  ['Aiming', [['sens', 'Look speed', 'range', .3, 3, .1, v => (+v).toFixed(1)], ['fov', 'Field of view', 'range', 70, 110, 1, v => Math.round(v) + '°'], ['aimHelp', 'Aim help', 'pick', [['off', 'Off'], ['normal', 'Normal'], ['strong', 'Strong']]], ['invertY', 'Invert up and down', 'bool']]],
  ['Touch', [['buttonSize', 'Button size', 'range', .8, 1.4, .1, pct], ['lookSmooth', 'Steady aim', 'bool', 'Ignores small bumps while you look around'], ['autoFire', 'Auto-fire', 'bool', 'Shoots while you are on target'], ['fireButton', 'Show fire button', 'bool', 'Off: the gun fires by itself when you are on target'], ['leftHanded', 'Left-handed controls', 'bool', 'Swaps the thumb sides'], ['vibrate', 'Vibration', 'bool']]],
  ['Picture', [['film', 'Film', 'pick', [['colour', 'Technicolor'], ['ink', 'Black ink'], ['off', 'Clean']]], ['quality', 'Quality', 'pick', [['auto', 'Auto'], ['high', 'High'], ['low', 'Low']]], ['shake', 'Screen shake', 'range', 0, 1, .1, pct], ['reduceFlash', 'Fewer flashes', 'bool', 'Calms the jackpot rays and bulbs']]],
];
export function settings(ctx, d) {
  const v = { ...d.values }, on = d.on || {};
  const rowH = ([k, l, t, a, b, c, f]) => t === 'range' ? `<label class="set"><span class="se-l">${l}</span><input type="range" data-k="${k}" min="${a}" max="${b}" step="${c}"><output class="num"></output></label>`
    : t === 'bool' ? `<button type="button" class="set sw" role="switch" data-k="${k}"><span class="se-l">${l}${a ? `<small>${a}</small>` : ''}</span><i class="rock"><u></u></i></button>`
      : `<div class="set"><span class="se-l">${l}</span><div class="seg" role="group" aria-label="${l}">${a.map(o => `<button type="button" data-k="${k}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div></div>`;
  const n = el(`<div class="screen settings" role="dialog" aria-label="Settings">${head('Settings', '<button type="button" class="btn sm wine reset">Reset</button>')}<div class="s-scroll">${SET.map(([t, r]) => `<section class="grp"><h2>${t}</h2>${r.filter(x => x[0] in v).map(rowH).join('')}</section>`).join('')}</div></div>`);
  const F = Object.fromEntries(SET.flatMap(s => s[1]).map(r => [r[0], r[6]]));
  const sync = () => { $$(n, 'input').forEach(i => { i.value = v[i.dataset.k]; paint(i); }); $$(n, '.sw').forEach(b => b.setAttribute('aria-checked', !!v[b.dataset.k])); $$(n, '.seg button').forEach(b => b.setAttribute('aria-pressed', v[b.dataset.k] === b.dataset.v)); };
  const paint = i => { i.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min) * 100) + '%'); i.nextElementSibling.textContent = F[i.dataset.k](+i.value); };
  const put = (k, x) => { v[k] = x; ctx.setting(k, x); on.change?.(k, x); };
  $$(n, 'input').forEach(i => { i.oninput = () => { paint(i); put(i.dataset.k, +i.value); }; i.onchange = () => ctx.play('ui_tap'); });
  $$(n, '.sw').forEach(b => b.onclick = () => { put(b.dataset.k, !v[b.dataset.k]); ctx.play('ui_tap', { pitch: v[b.dataset.k] ? 1.15 : .9 }); sync(); }); $$(n, '.seg button').forEach(b => b.onclick = () => { put(b.dataset.k, b.dataset.v); ctx.play('ui_tap'); sync(); });
  tap(ctx, $(n, '.back'), () => on.back?.(), 'ui_back'); tap(ctx, $(n, '.reset'), () => { const r = on.reset?.(); if (r && typeof r === 'object') { Object.assign(v, r.values || r); for (const k in v) ctx.setting(k, v[k]); sync(); } });
  ctx.mount(n, e => { if (isBack(e)) { $(n, '.back').click(); return true; } return (e.key === 'ArrowUp' || e.key === 'ArrowDown') ? arrows2(n, e) : false; }); sync(); ctx.focus($(n, '.back'));
}
const arrows2 = (n, e) => { const f = $$(n, 'button,input'), i = f.indexOf(document.activeElement); f[(i + (e.key === 'ArrowDown' ? 1 : -1) + f.length) % f.length].focus(); return true; };

// ---------------------------------------------------------------- how to play
const KEYS = [['W A S D', 'Move'], ['Mouse', 'Aim and fire'], ['R', 'Spin, stop a reel'], ['Shift', 'Dash'], ['Space', 'Jump'], ['Q', 'Swap gun'], ['E', 'Use']];
const keyRow = (h = 'lucky') => `<ul class="keys">${KEYS.map(([k, t]) => `<li><kbd>${k}</kbd>${h !== 'lucky' && k === 'R' ? 'Reload, special move' : t}</li>`).join('')}</ul>`;
const mc = (r, s) => miniSVG({ rank: r, suit: s, id: s + r });
export function how(ctx, d) {
  const on = d.on || {}, touch = ctx.device() === 'touch', H = d.hero && d.hero !== 'lucky' && HEROES[d.hero];
  let P = [
    ['Reload to spin', touch ? 'Every reload spins three reels. Tap the drums on your gun to spin, then tap to stop each one.' : 'Every reload spins three reels. Press R again to stop each reel yourself.', `<div class="hw-reels"><span data-sym="cherry" data-px="90"></span><span data-sym="cherry" data-px="90"></span><span data-sym="gem" data-px="90"></span></div>`],
    ['Bullets do what lands', 'Two alike hits harder. Three alike is a jackpot. Seven matches anything.', `<ul class="hw-sym">${SYMBOL_IDS.map(s => `<li><span data-sym="${s}" data-px="54"></span><b>${SYMBOLS[s].effect}</b></li>`).join('')}</ul>`],
    ['Build a poker hand', 'Take a card after each wave. Each one is a perk, and your best hand multiplies all damage.', `<div class="hw-hand">${[[12, 'H'], [12, 'C'], [7, 'S'], [7, 'D'], [7, 'H']].map(c => `<div class="mc">${mc(...c)}</div>`).join('')}</div><div class="hw-tag">Full house <b class="num">×2.4</b></div>`],
    ['Beat 25 waves', 'A boss waits every fifth wave, in its own room. Bullets barely scratch it until you beat it at its game. The last one is The House.', `<div class="hw-bosses">${['The Pit Boss', 'The One-Armed Bandit', 'Lady Twenty-One', 'The Piggy Banker', 'The House'].map(bossArt).join('')}</div>`],
    ['Ride or cash out', 'Kills fill the pot. Bank it, or ride for a bigger multiplier and risk it. Chips are play money and can’t be bought.', `<div class="hw-pot">${[5, 8, 3].map((k, i) => `<div>${Array.from({ length: k }, () => `<i class="c${i}"></i>`).join('')}</div>`).join('')}${chipGuy('thumb')}</div>`],
  ];
  // the other characters do not spin reels: their game comes first
  if (H) { const w = weaponsOf(H.id); P = [[`${H.name} plays ${H.game}`, H.desc, `<div class="hw-hero" style="--c:${H.color}">${heroPic(H.id)}</div>`], ['Their gear', WEAPONS[H.start].desc, `<div class="hw-gear">${w.map(id => `<div>${gunSVG(id, 'house')}<b>${esc(WEAPONS[id].name)}</b></div>`).join('')}</div>`], ...P.slice(2)]; }
  const n = el(`<div class="screen how" role="dialog" aria-label="How to play">${head('How to play')}<div class="hw-row" tabindex="-1">${P.map(([t, b, a], i) => `<section class="hw p${i}"><div class="hw-art">${a}</div><h2>${t}</h2><p>${b}</p></section>`).join('')}</div>
    <footer class="hw-foot">${touch ? '<p>Left thumb moves, right thumb aims. Your gun fires by itself once it is on target.</p>' : keyRow(d.hero)}<div class="hw-nav"><div class="dots">${P.map(() => '<i></i>').join('')}</div><button type="button" class="btn go hw-next"><span>Next</span></button></div></footer></div>`);
  putSyms(n); const r = $(n, '.hw-row'), dots = $$(n, '.dots i'), nx = $(n, '.hw-next'); let at = 0;
  const paged = () => r.scrollWidth > r.clientWidth + 8, page = () => (r.scrollWidth - r.clientWidth ? Math.round(r.scrollLeft / (r.scrollWidth - r.clientWidth) * (P.length - 1)) : 0);
  const upd = () => { at = page(); dots.forEach((x, i) => x.classList.toggle('on', i === at)); nx.firstElementChild.textContent = !paged() || at === P.length - 1 ? 'Got it' : 'Next'; };
  const to = i => { const c = r.children[Math.max(0, Math.min(P.length - 1, i))]; r.scrollTo({ left: c.offsetLeft - r.offsetLeft - parseFloat(getComputedStyle(r).paddingLeft), behavior: calm() ? 'auto' : 'smooth' }); };
  r.onscroll = upd; const ro = new ResizeObserver(upd); ro.observe(r);
  nx.onclick = () => { if (paged() && at < P.length - 1) { ctx.play('card_flip'); to(at + 1); } else { ctx.play('ui_back'); on.back?.(); } }; tap(ctx, $(n, '.back'), () => on.back?.(), 'ui_back');
  ctx.mount(n, e => { if (isBack(e)) { $(n, '.back').click(); return true; } if (paged() && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { to(at + (e.key === 'ArrowRight' ? 1 : -1)); return true; } return false; }, () => ro.disconnect()); upd(); ctx.focus(nx);
  $$(n, '.hw').forEach((x, i) => anim(x, [{ transform: `translateY(50px) rotate(${i % 2 ? 3 : -3}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 480, { easing: SPRING, delay: i * 70, fill: 'backwards' }));
}

// ---------------------------------------------------------------- pause
export function pause(ctx, d) {
  const on = d.on || {}, h = d.hand || [], ev = evalHand(h);
  const n = el(`<div class="screen pause" role="dialog" aria-label="Paused"><div class="pz"><div class="pz-stripe"><i></i><i></i><i></i></div><h1>Intermission</h1><div class="pz-info"><span>Wave ${d.wave} of 25</span>${pill(d.pot)}</div>${h.length ? `<div class="pz-hand">${h.map(c => `<div class="pz-c"><div class="mc">${miniSVG(c)}</div><p><b>${esc(c.name)}</b>${esc(c.desc)}</p></div>`).join('')}</div>` : ''}${h.length ? `<div class="be-line"><span class="be-name">${ev.name}</span><b class="num be-mult">${mult(ev.mult)}</b></div>` : ''}
    <div class="pz-b"><button type="button" class="btn go res"><span>Resume</span></button><div class="t-row"><button type="button" class="btn wine pset">Settings</button><button type="button" class="btn wine quit">Quit run</button></div></div>${ctx.device() === 'touch' ? '' : keyRow(d.hero)}</div></div>`);
  if (d.charms?.length) { $(n, '.pz-info').after(itemGrid(ctx, { ids: d.charms, combos: d.combos || [] })); $(n, '.pz').classList.add('full'); }
  tap(ctx, $(n, '.res'), () => on.resume?.()); tap(ctx, $(n, '.pset'), () => on.settings?.()); const q = $(n, '.quit'); let sure = 0;
  q.onclick = () => { if (sure) { ctx.play('ui_back'); on.quit?.(); return; } sure = 1; ctx.play('ui_tap'); q.textContent = 'Tap to confirm'; setTimeout(() => { sure = 0; if (q.isConnected) q.textContent = 'Quit run'; }, 2600); };
  ctx.mount(n, e => { if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (!e.repeat) $(n, '.res').click(); return true; } return arrows(n, e); }); ctx.focus($(n, '.res'));
  anim($(n, '.pz'), [{ transform: 'translateX(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 360);
}

// ---------------------------------------------------------------- results
export function results(ctx, d) {
  return new Promise(res => {
    const h = d.hand || [], ev = evalHand(h), mm = `${Math.floor((d.time || 0) / 60)}:${String(Math.floor((d.time || 0) % 60)).padStart(2, '0')}`, keep = d.won ? 1 : d.kept, got = Math.round((d.won || keep <= 1 ? d.payout : keep) || 0);
    const rows = [['Wave', `${d.wave} of 25`], ['Kills', d.kills, fmt], ['Headshots', d.headshots, fmt], ['Jackpots', d.jackpots, fmt], ['Best heat', d.bestHeat, fmt], ['Time', mm]].filter(r => r[1] != null);
    const n = el(`<div class="screen results ${d.prog ? 'hasp' : ''} ${d.won ? 'won' : 'lost'} ${d.beat ? 'beat' : ''}" role="dialog" aria-label="${d.beat ? 'You broke the House' : d.won ? 'Cashed out' : 'Busted'}"><div class="r-sun"><div class="ts-rays"></div></div><div class="r-in">
      <div class="r-hero"><div class="r-end"><i class="rib">The end</i></div>${chipGuy(d.won ? 'cheer' : 'sad', { cls: 'r-m' })}<h1>${d.beat ? 'You broke the House' : d.won ? 'Cashed out' : 'Busted'}</h1>${d.newBest ? '<div class="r-best">New best</div>' : ''}${h.length ? `<div class="r-hand">${h.map(c => `<div class="mc">${miniSVG(c)}</div>`).join('')}</div><p class="r-hn">${ev.name} ${mult(ev.mult)}</p>` : ''}</div>
      <div class="ticket"><ul>${rows.map(([l, v]) => `<li><span>${l}</span><b class="num">${typeof v === 'string' ? v : ''}</b></li>`).join('')}</ul><div class="tk-sum"><span>${d.won ? (d.ride > 1 ? `Pot ${fmt(d.pot)} ${mult(d.ride)}` : 'Pot') : `Pot ${fmt(d.pot)}${d.ride > 1 ? ' ' + mult(d.ride) : ''}. You keep${keep > 0 && keep < 1 ? ` ${Math.round(keep * 100)}%` : ''}`}</span><b class="num"><i>0</i></b></div><div class="tk-bank"><span>In the bank</span>${pill(d.bank - got)}</div></div>
      ${d.prog ? progStrip(d.prog) : ''}
      <div class="r-b"><button type="button" class="btn go again"><span>Play again</span></button><button type="button" class="btn wine menu">Menu</button></div></div></div>`);
    let done = false, skip = false, fin = false; const stops = [], end = v => { if (fin) return; fin = true; ctx.play('ui_tap'); ctx.close(n); res(v); };
    const li = $$(n, '.ticket li'), sum = $(n, '.tk-sum'), bk = $(n, '.tk-bank'), pay = $(n, '.tk-sum i'), bn = $(n, '.tk-bank .num'); [...li, sum, bk].forEach(x => x.style.opacity = 0);
    const show = x => { x.style.opacity = ''; if (!skip) anim(x, [{ transform: 'translateX(-22px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); };
    const finish = () => { if (done) return; skip = done = true; stops.forEach(f => f()); [...li, sum, bk].forEach(x => x.style.opacity = ''); li.forEach((x, i) => { if (typeof rows[i][1] !== 'string') x.lastElementChild.textContent = (rows[i][2] || fmt)(rows[i][1]); }); pay.textContent = fmt(got); bn.textContent = fmt(d.bank); if (d.prog) runStrip(ctx, n, d.prog, wait, () => true); };
    (async () => {
      await wait(420); for (let i = 0; i < li.length; i++) { if (skip || !n.isConnected) return; show(li[i]); if (typeof rows[i][1] !== 'string') stops.push(roll(li[i].lastElementChild, 0, rows[i][1], 260, rows[i][2] || fmt)); ctx.play('chip', { pitch: 1 + i * .07, vol: .7 }); await wait(130); }
      await wait(120); if (skip || !n.isConnected) return; show(sum); let k = 0; stops.push(roll(pay, 0, got, 950, fmt, () => { if (++k % 7 === 0) ctx.play('chip', { pitch: 1 + Math.min(1, k / 60), vol: .5 }); })); await wait(980); if (skip || !n.isConnected) return;
      anim(pay, [{ transform: 'scale(1.35)' }, { transform: 'none' }], 420, { easing: SPRING }); ctx.play('chip_burst'); show(bk); stops.push(roll(bn, d.bank - got, d.bank, 500)); await wait(520); done = true; if (d.prog && !skip && n.isConnected) runStrip(ctx, n, d.prog, wait, () => skip);
    })();
    $(n, '.again').onclick = () => end('again'); $(n, '.menu').onclick = () => end('menu'); $(n, '.ticket').onclick = finish;
    const ok = performance.now() + 500; ctx.mount(n, e => { if (e.key === 'Escape') { end('menu'); return true; } if ((e.key === 'Enter' || e.key === ' ') && (e.repeat || performance.now() < ok)) return true; if ((e.key === 'Enter' || e.key === ' ') && !n.contains(document.activeElement)) { $(n, '.again').focus(); return true; } return arrows(n, e); });
    ctx.focus($(n, '.again'));
    anim($(n, 'h1'), [{ transform: 'scale(1.9) rotate(-8deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420, { easing: SPRING }); anim($(n, '.ticket'), [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 460, { delay: 120, fill: 'backwards' }); $$(n, '.r-hand .mc').forEach((c, i) => anim(c, [{ transform: 'translateY(40px) rotate(20deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380, { easing: SPRING, delay: 200 + i * 60, fill: 'backwards' }));
    if (d.newBest) anim($(n, '.r-best'), [{ transform: 'scale(0) rotate(40deg)' }, { transform: 'none' }], 520, { easing: SPRING, delay: 1900, fill: 'backwards' });
  });
}
