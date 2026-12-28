// The card tables. Choose a game, play one hand. Resolves with { r: 0 lost, 1 even, 2 won, 3 won big } and how it went. The game pays: chips at the side table, an item pick at the high table.
import { evalHand } from '../cards.js';
import { newDeck, bjValue, bjResult, isNatural, dealerDraws, pokerResult, hiloOk, handRank, RULES, EDGE_MAX, trades, houseTrades, houseKeeps } from '../tables.js';
import { TIERS, prizeFor } from '../charms.js';
import { el, $, $$, fmt, anim, roll, wait, esc, calm, SPRING, OUT, IN } from './dom.js';
import { I } from './icons.js';
import { miniSVG, cardLabel, back } from './cardart.js';
import { chipGuy, bossArt, star } from './mascot.js';

const GAMES = {
  bj: { name: 'Blackjack', line: 'Get closer to 21 than the house without going over', best: 'Hit 21 for' },
  draw: { name: 'Five-card draw', line: 'Play the cards you already hold. Swap any of them once', best: L => L > 3 ? 'A straight or better for' : 'Three of a kind or better for' },
  hilo: { name: 'Higher or lower', line: 'Call the next card. Stop when you like, or push on', best: 'Three right calls for' },
};
const pick = a => a[Math.random() * a.length | 0];
export function cardTable(ctx, d) {
  const { play, mount } = ctx;
  return new Promise(res => {
    let busy = true, keys = {}, finished = false; const L = Math.min(EDGE_MAX, d.edge || 0), rules = k => { const t = RULES[k](L).filter(Boolean).join('. ').replace(/\. ([a-z])/g, ', $1'); return t; }; const T = calm() ? .15 : 1, S = ms => wait(ms * T);
    const n = el(`<div class="screen between ctable ${d.boss ? 'boss' : ''}" role="dialog" aria-label="Card table"><div class="b-sky"></div><div class="b-table"><div class="b-felt"></div></div>
      <header class="ct-head"><div class="ct-host">${d.host ? bossArt(d.host) : chipGuy('thumb', { legs: false })}</div><p class="ct-say" aria-live="polite"></p></header><div class="ct-body"></div></div>`);
    const q = s => $(n, s), body = q('.ct-body'), alive = () => n.isConnected && !finished;
    const say = t => { const e = q('.ct-say'); if (e.textContent === t) return; e.textContent = t; anim(e, [{ transform: 'scale(.86) rotate(-2deg)' }, { transform: 'none' }], 260, { easing: SPRING }); };
    const show = (html, k = {}) => { body.innerHTML = html; keys = k; return body; };
    const btn = (label, cls = '', extra = '') => `<button type="button" class="btn ${cls}" ${extra}><span>${label}</span></button>`;
    // one playing card on the felt, face down until flipped
    const mk = (c, up = true) => { const m = el(`<div class="pc ${up ? '' : 'down'}" role="img" aria-label="${up ? esc(cardLabel(c).split(',')[0]) : 'Face down'}"><div class="pc-in"><div class="mc">${miniSVG(c)}</div><div class="mc pc-b">${back()}</div></div></div>`); m.card = c; return m; };
    const flyIn = (m, i = 0) => { play('card_deal', { pitch: 1 + i * .05 }); anim(m, [{ transform: 'translate(40vw,-70vh) rotate(70deg)' }, { transform: 'none' }], 330); };
    const flip = m => { m.classList.remove('down'); m.setAttribute('aria-label', cardLabel(m.card).split(',')[0]); play('card_flip'); };

    // ---- choose a game
    const top = d.boss ? 'gold' : 'the top prize', pay = r => { const z = prizeFor(r); return d.boss ? { c: TIERS[z.tier].color, t: TIERS[z.tier].name, s: `pick from ${z.n}` } : { c: ['#8a6a58', '#c98a5a', '#3d948c', '#e2ad45'][r], t: I.chip + fmt(d.pays[r]), s: '' }; };
    function lobby() {
      say(!L ? 'Psst. Quick hand before the next wave?' : L === 1 ? 'Beat me again. My table, my rules' : pick(['House rules changed a little. You understand', 'You keep winning, so I keep adjusting', 'The odds? Do not worry about the odds']));
      show(`<h2 class="b-q">${d.boss ? 'The high table' : 'The side table'}</h2><div class="ct-edge" role="img" aria-label="House edge ${L + 1} of ${EDGE_MAX + 1}"><b>House edge</b>${Array.from({ length: EDGE_MAX + 1 }, (_, i) => `<i class="${i <= L ? 'on' : ''}"></i>`).join('')}</div><div class="ct-games">${Object.keys(GAMES).map((k, i) => `<button type="button" class="ct-game g-${k}" data-k="${k}"><span class="ct-ic">${pic(k)}</span><span class="ct-t"><b>${GAMES[k].name}</b><span>${rules(k)}</span><em>${typeof GAMES[k].best === 'function' ? GAMES[k].best(L) : GAMES[k].best} ${top}</em></span></button>`).join('')}</div>
        <div class="ct-pays" aria-label="What each result pays">${[['Win big', 3], ['Win', 2], ['Lose', 0]].map(([t, r]) => { const z = pay(r); return `<div style="--c:${z.c}"><b>${t}</b><span><i></i>${z.t}${z.s ? `<small>${z.s}</small>` : ''}</span></div>`; }).join('')}</div>`, { 1: () => go('bj'), 2: () => go('draw'), 3: () => go('hilo'), Enter: () => go('bj') });
      $$(body, '.ct-game').forEach((b, i) => { b.onclick = () => go(b.dataset.k); anim(b, [{ transform: `translateX(${i % 2 ? 110 : -110}vw)` }, { transform: 'none' }], 420, { delay: i * 70 * T, fill: 'backwards' }); }); play('card_deal');
      setTimeout(() => { busy = false; }, 420 * T);
    }
    const pic = k => { const c = (r, s) => miniSVG({ id: s + r, rank: r, suit: s }); return k === 'bj' ? `<i>${c(14, 'S')}</i><i>${c(11, 'H')}</i>` : k === 'draw' ? `<i>${c(12, 'D')}</i><i>${c(12, 'C')}</i><i>${c(12, 'H')}</i>` : `<i>${c(5, 'C')}</i><i>${back()}</i>`; };
    const go = k => { if (busy) return; busy = true; play('ui_tap'); ({ bj: blackjack, draw, hilo })[k](); };

    // ---- blackjack
    async function blackjack() {
      const deck = newDeck(), me = [], house = []; say(L ? 'House rules apply. Good luck, kid' : 'Dealer stands on 17. Good luck, kid');
      show(`<div class="ct-side"><div class="ct-lab"><b>House</b><span class="num hv"></span></div><div class="ct-row hr"></div></div><div class="ct-side"><div class="ct-row mr"></div><div class="ct-lab"><b>You</b><span class="num mv"></span></div></div><div class="ct-acts">${btn('Hit', 'wine hit', 'disabled')}${btn('Stand', 'go stand', 'disabled')}</div>`, { 1: () => hit(), 2: () => stand(), Enter: () => stand() });
      const H = q('.hr'), M = q('.mr'), val = () => { const v = bjValue(me); q('.mv').textContent = v.total; q('.mv').classList.toggle('hot', v.total === 21); }, able = v => { busy = !v; $$(body, '.ct-acts button').forEach(b => { b.disabled = !v; }); };
      const deal = async (to, row, up = true) => { const c = deck.pop(); to.push(c); const m = mk(c, up); row.append(m); flyIn(m, to.length); await S(240); return m; };
      await deal(me, M); val(); const up1 = await deal(house, H, L < 5); if (L < 5) q('.hv').textContent = bjValue(house).total; await deal(me, M); val(); const hole = await deal(house, H, false); if (!alive()) return;
      q('.hit').onclick = () => hit(); q('.stand').onclick = () => stand();
      if (isNatural(me)) { say('Twenty-one. Straight off the deck'); play('pair'); await S(700); return end(); } able(true); say(`You have ${bjValue(me).total}. Another card?`);
      async function hit() { if (busy) return; able(false); await deal(me, M); val(); if (!alive()) return; const t = bjValue(me).total; if (t > 21) { say('Too many'); await S(500); return end(); } if (t === 21) { say('Twenty-one!'); play('pair'); await S(500); return stand(true); } able(true); say(t > 16 ? `${t}. Feeling brave?` : `${t}. Another?`); }
      async function stand(f) { if (busy && !f) return; able(false); if (up1.classList.contains('down')) flip(up1); flip(hole); await S(420); if (!alive()) return; q('.hv').textContent = bjValue(house).total; while (dealerDraws(house, L) && alive()) { await S(260); await deal(house, H); q('.hv').textContent = bjValue(house).total; } await S(420); end(); }
      function end() { if (!alive()) return; if (hole.classList.contains('down')) { if (up1.classList.contains('down')) flip(up1); flip(hole); q('.hv').textContent = bjValue(house).total; } able(false); verdict(bjResult(me, house, L), { total: bjValue(me).total }); }
    }

    // ---- five-card draw: five random cards each, then trade-ins
    async function draw() {
      const deck = newDeck(), mine = [], house = [], sw = new Set(); let left = trades(L), hs = houseTrades(L); for (let i = 0; i < 5; i++) { mine.push(deck.pop()); house.push(deck.pop()); }
      say(left > 1 ? 'Fresh deck. You get two trade-ins' : 'Fresh deck. One trade-in, so choose well');
      show(`<div class="ct-side"><div class="ct-lab"><b>House</b><span class="hv"></span></div><div class="ct-row five hr"></div></div><div class="ct-side"><div class="ct-lab"><b class="mv"></b></div><div class="ct-row five mr"></div><p class="ct-note"></p></div><div class="ct-acts">${btn('Trade in', 'wine trade', 'disabled')}${btn('Show hands', 'go stand', 'disabled')}</div>`, { Enter: () => sw.size ? trade() : showdown(), ...Object.fromEntries([1, 2, 3, 4, 5].map(i => [i, () => mark(i - 1)])) });
      const H = q('.hr'), M = q('.mr'), b = q('.stand'), tb = q('.trade'); let els = [];
      const label = () => { const hot = evalHand(mine); q('.mv').textContent = hot.name; els.forEach((m, i) => { m.classList.toggle('hot', !sw.has(i) && handRank(hot.id) > 0 && hot.scoring.includes(mine[i].id)); m.classList.toggle('swap', sw.has(i)); m.setAttribute('aria-pressed', sw.has(i)); }); tb.firstElementChild.textContent = sw.size ? `Trade ${sw.size}` : 'Trade in'; tb.disabled = busy || !sw.size || !left; b.disabled = busy; q('.ct-note').textContent = left > 1 ? 'Tap the cards you want to trade. Two trade-ins left' : left ? 'Tap the cards you want to trade. Last trade-in' : 'No trade-ins left'; };
      for (let i = 0; i < 5; i++) { const h = mk(house[i], false); H.append(h); flyIn(h, i); const m = mk(mine[i]); m.setAttribute('role', 'button'); m.tabIndex = 0; m.onclick = () => mark(i); M.append(m); els.push(m); flyIn(m, i); await S(110); if (!alive()) return; }
      await S(260); busy = false; label(); b.onclick = () => showdown(); tb.onclick = () => trade();
      function mark(i) { if (busy || !left) return; sw.has(i) ? sw.delete(i) : sw.add(i); play('card_pick', { pitch: 1 + i * .05 }); label(); }
      const toss = o => anim(o, [{ transform: 'none' }, { transform: 'translate(-40vw,-60vh) rotate(-60deg)' }], 240, { easing: IN, fill: 'forwards' });
      async function trade() {
        if (busy || !sw.size || !left) return; busy = true; left--; b.disabled = tb.disabled = true;
        for (const i of [...sw].sort()) { const o = els[i], c = deck.pop(); mine[i] = c; toss(o); await S(130); const m = mk(c); m.setAttribute('role', 'button'); m.tabIndex = 0; m.onclick = () => mark(i); o.replaceWith(m); els[i] = m; flyIn(m, i); await S(170); if (!alive()) return; }
        sw.clear(); const e = evalHand(mine); say(handRank(e.id) >= 3 ? 'Well, well' : handRank(e.id) ? 'Not bad' : left ? 'Ouch. Try again' : 'Keep a straight face'); play(handRank(e.id) ? 'hand_up' : 'card_flip'); await S(300); busy = false; label();
      }
      async function showdown() {
        if (busy) return; busy = true; sw.clear(); left = 0; label(); q('.ct-note').textContent = '';
        while (hs-- > 0) { const keep = houseKeeps(house), out = house.map((c, i) => keep.includes(c) ? -1 : i).filter(i => i >= 0); if (!out.length) break; say(`The house trades ${out.length}`); await S(420); for (const i of out) { if (!alive()) return; const o = H.children[i], c = deck.pop(); house[i] = c; toss(o); await S(90); const m = mk(c, false); o.replaceWith(m); flyIn(m, i); await S(90); } await S(350); if (!alive()) return; }
        for (const h of [...H.children]) { flip(h); await S(150); if (!alive()) return; } const ev = evalHand(house); q('.hv').textContent = ev.name; [...H.children].forEach((h, i) => h.classList.toggle('hot', handRank(ev.id) > 0 && ev.scoring.includes(house[i].id))); await S(700); if (alive()) verdict(pokerResult(mine, house, L));
      }
    }

    // ---- higher or lower
    async function hilo() {
      const deck = newDeck(); let cur = deck.pop(), right = 0; while (L > 3 && (cur.rank < 6 || cur.rank > 10)) { deck.unshift(cur); cur = deck.pop(); } say('Three right calls and you clean me out');
      show(`<div class="ct-ladder">${[1, 2, 3].map(r => { const z = pay(r === 1 && L > 5 ? 0 : r); return `<div style="--c:${z.c}"><b>${z.t}</b></div>`; }).join('')}</div><div class="ct-row big hr"></div><p class="ct-note">Matching cards count as ${L < 2 ? 'right' : 'wrong'}. One wrong call and you drop to the losing prize</p><div class="ct-acts">${btn('Lower', 'wine lo', 'disabled')}${btn('Higher', 'go hi', 'disabled')}</div><div class="ct-acts">${btn('Take the prize', 'sm wine stop', 'disabled')}</div>`, { 1: () => call(false), 2: () => call(true), ArrowDown: () => call(false), ArrowUp: () => call(true), Enter: () => right ? stop() : call(cur.rank < 8) });
      const row = q('.hr'), able = v => { busy = !v; q('.lo').disabled = q('.hi').disabled = !v; q('.stop').disabled = !v || !right; }; const f = mk(cur); row.append(f); flyIn(f); await S(340); if (!alive()) return; q('.lo').onclick = () => call(false); q('.hi').onclick = () => call(true); q('.stop').onclick = () => stop(); able(true);
      const stop = () => { if (busy || !right) return; able(false); verdict({ r: right === 1 && L > 5 ? 0 : right, why: right > 1 ? 'Two right calls' : 'One right call' }); };
      async function call(up) {
        if (busy) return; able(false); play('ui_tap'); const nx = deck.pop(), m = mk(nx, false); row.append(m); flyIn(m, right); await S(430); if (!alive()) return; flip(m); await S(480); if (!alive()) return; const ok = hiloOk(cur, nx, up, L); m.classList.add(ok ? 'hot' : 'swap');
        if (!ok) { play('deny'); say('Oh, tough luck'); await S(650); return verdict({ r: 0, why: nx.rank === cur.rank ? 'A match. The house takes those now' : up ? 'It was lower' : 'It was higher' }); }
        right++; cur = nx; play('kill_combo', { pitch: 1 + right * .16 }); const st = $$(body, '.ct-ladder div')[right - 1]; st.classList.add('on'); anim(st, [{ transform: 'scale(1.3)' }, { transform: 'none' }], 320, { easing: SPRING }); if (right === 3) { say('You cleaned me out'); await S(650); return verdict({ r: 3, why: 'Three right calls' }); } say(right === 2 ? `One more for ${top}. Or walk away` : 'Right. Again?'); able(true); if (row.children.length > 3) row.firstElementChild.remove();
      }
    }

    // ---- the result
    async function verdict({ r, why }, info = {}) {
      busy = true; const t = ['You lose', 'Even', 'You win', 'You win big'][r]; play(['lose', 'reel_stop', 'pair', 'jackpot'][r]); const v = el(`<div class="ct-verdict r${r}"><b>${t}</b><span>${esc(why)}</span></div>`); n.append(v); anim(v, [{ transform: 'translate(-50%,-50%) scale(2.2) rotate(8deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(-3deg)', opacity: 1 }], 300, { easing: SPRING });
      say(['The house always has a consolation prize', 'Call it even. Have a small one', d.boss ? 'Fair and square. Pick your prize' : 'Fair and square', 'Highway robbery. Help yourself'][r]); if (!d.boss) { const c = el(`<em class="ct-won">${I.chip}<b class="num">0</b></em>`); v.append(c); setTimeout(() => { if (!alive()) return; roll(c.lastElementChild, 0, d.pays[r], 520); play('chip_burst'); }, 260 * T); }
      await wait(calm() ? 700 : 1500); if (!alive()) return; finished = true; ctx.close(n); res({ r, info });
    }
    mount(n, e => { if (e.repeat) return ['Enter', ' '].includes(e.key); const a = document.activeElement, on = n.contains(a) && (a.tagName === 'BUTTON' || a.getAttribute('role') === 'button'); if ((e.key === 'Enter' || e.key === ' ') && on && ctx.kbd()) { if (a.tagName !== 'BUTTON') { a.click(); return true; } return false; } const f = keys[e.key === ' ' ? 'Enter' : e.key]; if (f) { f(); return true; } return false; });
    lobby();
  });
}
