// After each wave: deal three cards, take one, then the big question. d.cards false: only the question.
import { HAND_SIZE, evalHand } from '../cards.js';
import { el, $, $$, fmt, mult, anim, roll, wait, esc, calm, bulbs, SPRING, OUT, IN } from './dom.js';
import { I } from './icons.js';
import { cardSVG, miniSVG, cardLabel, back } from './cardart.js';

// Shrink a title until its longest word fits.
function fit(n) { let s = parseFloat(getComputedStyle(n).fontSize); const words = n.textContent.split(' '), x = fit.c ||= document.createElement('canvas').getContext('2d'); x.font = `${s}px "Spicy Rice", Georgia, serif`; const w = Math.max(...words.map(t => x.measureText(t).width)) + 3; if (w > n.clientWidth) n.style.fontSize = Math.max(12, Math.floor(s * n.clientWidth / w * 4) / 4) + 'px'; }

export function between(ctx, d) {
  const { play, mount } = ctx;
  return new Promise(res => {
    const hand = d.hand || []; let choices = d.choices, sel = -1, drop = -1, busy = true, step = 1, finished = false, rerollCost = d.rerollCost, canReroll = d.canReroll, potWas = d.pot;
    const full = hand.length >= HAND_SIZE, before = evalHand(hand);
    const node = el(`<div class="screen between" role="dialog" aria-label="Wave cleared"><div class="b-sky"></div><div class="b-table"><div class="b-felt"></div></div>
      <header class="b-head"><b>Wave ${d.wave} cleared</b><span class="b-pot">${I.chip}<b class="num">${fmt(d.pot)}</b>${d.ride > 1 ? `<b class="num ride">${mult(d.ride)}</b>` : ''}</span></header>
      <div class="b-body"><div class="b-left"><h2 class="b-q">Pick a card</h2><div class="b-cards" role="group" aria-label="Cards on offer"></div></div>
        <div class="b-right"><div class="b-eval"><div class="be-line"><span class="be-name"></span><b class="num be-mult"></b></div><div class="be-sub"></div></div><div class="b-hand"></div>
          <div class="b-acts"><button type="button" class="btn sm wine b-reroll">${I.spin}<span></span></button><button type="button" class="btn sm wine b-skip">Skip</button><button type="button" class="btn go b-take" disabled><span>Take card</span></button></div></div></div></div>`);
    const q = s => $(node, s), row = q('.b-cards'), hEl = q('.b-hand'), take = q('.b-take'), alive = () => node.isConnected && !finished;

    function drawHand() {
      hEl.innerHTML = ''; hEl.classList.toggle('pick', full && sel >= 0);
      const next = sel >= 0 ? hand.filter((_, i) => i !== drop).concat(choices[sel]) : hand, ev = evalHand(next);
      hand.forEach((c, i) => {
        const dropping = full && sel >= 0; const b = el(`<${dropping ? 'button type="button"' : 'div'} class="mc ${ev.scoring.includes(c.id) && ev.mult > 1 && i !== drop ? 'hot' : ''} ${i === drop ? 'drop' : ''}" ${dropping ? `aria-pressed="${i === drop}"` : ''} aria-label="${dropping ? 'Drop ' : ''}${esc(cardLabel(c))}">${miniSVG(c)}${i === drop ? '<em>Drop</em>' : ''}</${dropping ? 'button' : 'div'}>`);
        if (dropping) b.onclick = () => { if (busy) return; drop = i; play('ui_tap'); drawHand(); $$(hEl, 'button')[i]?.focus({ preventScroll: true }); };
        hEl.append(b);
      });
      for (let i = hand.length; i < HAND_SIZE; i++) {
        const ghost = i === hand.length && sel >= 0; const g = el(`<div class="mc ${ghost ? 'new' : 'empty'} ${ghost && ev.scoring.includes(choices[sel].id) && ev.mult > 1 ? 'hot' : ''}">${ghost ? miniSVG(choices[sel]) : ''}</div>`); hEl.append(g); if (ghost) anim(g, [{ transform: 'translateY(-24px) scale(1.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280, { easing: SPRING });
      }
      const n = q('.be-name'), m = q('.be-mult'), s = q('.be-sub'), up = ev.mult > before.mult, down = ev.mult < before.mult;
      n.textContent = ev.name; m.textContent = mult(ev.mult); q('.b-eval').className = 'b-eval ' + (sel < 0 ? '' : up ? 'up' : down ? 'down' : 'same');
      s.textContent = sel < 0 ? (hand.length ? 'Your hand multiplies all damage' : 'Matching cards multiply all damage') : full ? `Was ${before.name} ${mult(before.mult)}. Tap a card to drop it instead` : up ? `Up from ${before.name === 'No cards yet' ? 'no cards' : before.name} ${mult(before.mult)}` : 'Same damage, plus the card’s own perk';
      if (sel >= 0) anim(m, [{ transform: up ? 'scale(1.5)' : 'scale(1.15)' }, { transform: 'none' }], 320, { easing: SPRING });
      take.disabled = sel < 0; take.firstElementChild.textContent = 'Take card';
      const r = q('.b-reroll'); r.hidden = rerollCost == null || !d.on?.reroll; r.disabled = !canReroll; r.lastElementChild.textContent = rerollCost ? `Redeal ${fmt(rerollCost)}` : 'Free redeal';
    }
    function choose(i) {
      if (busy || step !== 1 || !choices[i]) return; if (sel === i) return; sel = i; play('card_pick', { pitch: .95 + i * .06 });
      if (full) { let best = -1; hand.forEach((c, k) => { const v = evalHand(hand.filter((_, j) => j !== k).concat(choices[i])).mult - (c.face ? .001 : 0) - c.rank * 1e-5; if (v > best) { best = v; drop = k; } }); }
      $$(row, '.card').forEach((c, k) => { c.classList.toggle('sel', k === i); c.setAttribute('aria-pressed', k === i); }); drawHand();
    }
    async function deal() {
      busy = true; sel = drop = -1; row.innerHTML = ''; drawHand(); const mine = choices;
      const els = choices.map((c, i) => { const b = el(`<button type="button" class="card" aria-label="${esc(cardLabel(c))}. ${esc(c.desc)}" aria-pressed="false"><span class="c-in"><span class="c-face">${cardSVG(c)}<span class="c-txt"><b>${esc(c.name)}</b><span>${esc(c.desc)}</span></span></span><span class="c-back">${back()}</span></span></button>`); b.onclick = () => choose(i); row.append(b); return b; }); $$(row, '.c-txt b').forEach(fit);
      const f = calm() ? .15 : 1;
      els.forEach((b, i) => { b.firstElementChild.style.transform = 'rotateY(180deg)'; anim(b, [{ transform: `translate(${(1 - i) * 60}%, -120vh) rotate(${-30 + i * 22}deg)` }, { transform: 'none' }], 460, { delay: i * 110 * f, fill: 'backwards' }); setTimeout(() => alive() && play('card_deal', { pitch: 1 + i * .05 }), i * 110 * f + 60); });
      await wait(620 * f + 60);
      for (let i = 0; i < els.length; i++) { if (!alive() || mine !== choices) return; const c = els[i].firstElementChild; c.style.transform = ''; anim(c, [{ transform: 'rotateY(180deg) scale(1)' }, { transform: 'rotateY(90deg) scale(1.08)', offset: .5 }, { transform: 'rotateY(0) scale(1)' }], 340, { easing: 'ease-out' }); play('card_flip', { pitch: 1 + i * .06 }); await wait(130 * f); }
      busy = false;
    }
    async function confirm(skip) {
      if (busy || step !== 1 || (!skip && sel < 0)) return; busy = true;
      const pick = skip ? null : sel, discard = skip || !full ? null : drop, next = skip ? hand : hand.filter((_, i) => i !== discard).concat(choices[sel]), ev = evalHand(next);
      if (!skip) {
        const src = $$(row, '.card')[sel], dst = hEl.children[full ? drop : hand.length], a = src.getBoundingClientRect(), b = dst.getBoundingClientRect(); play('card_pick', { pitch: 1.2 });
        anim(src, [{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${b.width / a.width}) rotate(8deg)`, opacity: .4 }], 300, { easing: 'cubic-bezier(.5,-.2,.6,1)', fill: 'forwards' });
        if (ev.mult > before.mult) setTimeout(() => alive() && play('hand_up'), 260);
      } else play('ui_tap');
      $$(row, '.card').forEach((c, i) => i !== pick && anim(c, [{ transform: 'none' }, { transform: 'translateY(-110vh) rotate(20deg)' }], 340, { easing: IN, fill: 'forwards', delay: i * 40 }));
      await wait(calm() ? 60 : 380); if (!alive()) return; stepTwo(pick, discard, next, ev);
    }
    function stepTwo(pick, discard, next, ev) {
      step = 2; const w = d.wave + 1;
      const body = el(`<div class="b-body two"><div class="b-kept"><div class="b-hand">${Array.from({ length: HAND_SIZE }, (_, i) => next[i] ? `<div class="mc ${ev.mult > 1 && ev.scoring.includes(next[i].id) ? 'hot' : ''}">${miniSVG(next[i])}</div>` : '<div class="mc empty"></div>').join('')}</div><div class="be-line"><span class="be-name">${esc(ev.name)}</span><b class="num be-mult">${mult(ev.mult)}</b></div></div>
        <div class="b-big"><button type="button" class="big ride" aria-label="Let it ride. Play wave ${w}. The whole pot will be worth ${mult(d.nextRide)}"><span class="big-in">${bulbs(24, 8)}<span class="big-t">Let it ride</span><b class="num big-n">${mult(d.nextRide)}</b><span class="big-s">${d.last ? `<em>The House is waiting.</em> ` : d.nextBoss ? `<em>${esc(d.bossName || 'Boss')} next.</em> ` : ''}Clear wave ${w} and the whole pot pays ${mult(d.nextRide)}. Go down and you keep about a third.</span></span></button>
        <button type="button" class="big cash" aria-label="Cash out ${fmt(d.payout)} chips and end the run"><span class="big-in"><span class="big-t">Cash out</span><b class="num big-n">${I.chip}<i>0</i></b><span class="big-s">${d.ride > 1 ? `${fmt(d.pot)} ${mult(d.ride)}, banked` : 'All of it banked'}. Ends the run.</span></span></button></div></div>`);
      q('.b-body').replaceWith(body); const [r, c] = $$(body, '.big');
      const end = (action, b) => { if (finished || busy) return; busy = true; play('reel_stop', { pitch: action === 'cash' ? 1.2 : 1 }); b.classList.add('chosen'); (b === r ? c : r).classList.add('unchosen'); setTimeout(() => { if (!alive()) return; finished = true; ctx.close(node); res({ pick, discard, action }); }, calm() ? 60 : 420); };
      r.onclick = () => end('ride', r); c.onclick = () => end('cash', c);
      anim(r, [{ transform: 'translateX(-110vw)' }, { transform: 'none' }], 520, { easing: OUT }); anim(c, [{ transform: 'translateX(110vw)' }, { transform: 'none' }], 520, { easing: OUT, delay: 60, fill: 'backwards' }); play('reel_stop', { pitch: .8 });
      setTimeout(() => roll($(c, '.big-n i'), 0, d.payout, 700, fmt), 260);
      setTimeout(() => { busy = false; if (alive() && ctx.kbd()) r.focus({ preventScroll: true }); }, calm() ? 60 : 420);
    }
    take.onclick = () => confirm(false); q('.b-skip').onclick = () => confirm(true);
    q('.b-reroll').onclick = () => { if (busy || step !== 1) return; const r = d.on.reroll(); if (!r) { play('deny'); return; } choices = r; rerollCost = d.rerollCost; canReroll = d.canReroll; roll(q('.b-pot .num'), potWas, d.pot, 350); potWas = d.pot; play('card_deal'); deal(); }; // the caller updates its data object
    mount(node, e => {
      const k = e.key, btn = node.contains(document.activeElement) && document.activeElement.tagName === 'BUTTON';
      if (step === 1) {
        if (k >= '1' && k <= '3') { choose(+k - 1); return true; }
        if (k === 'r' || k === 'R') { const b = q('.b-reroll'); if (!b.hidden && !b.disabled) b.click(); return true; }
        if (k === 'ArrowLeft' || k === 'ArrowRight') { const n = choices.length; choose(sel < 0 ? 0 : (sel + (k === 'ArrowRight' ? 1 : n - 1)) % n); return true; }
        if (full && sel >= 0 && !busy && (k === 'ArrowUp' || k === 'ArrowDown')) { drop = (drop + (k === 'ArrowDown' ? 1 : hand.length - 1)) % hand.length; play('ui_tap'); drawHand(); return true; }
        if (k === 'Enter' || k === ' ') { if (e.repeat) return true; const a = document.activeElement; if (btn && !a.classList.contains('card') && !a.disabled) return false; if (btn && a.classList.contains('card') && !a.classList.contains('sel')) return false; confirm(false); return true; }
      } else {
        const [r, c] = $$(node, '.big'); if (k === '1') { r.click(); return true; } if (k === '2') { c.click(); return true; }
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) { (document.activeElement === r ? c : r).focus(); return true; }
        if (k === 'Enter' || k === ' ') { if (e.repeat) return true; if (btn) return false; r.focus(); return true; }
      }
      return false;
    });
    if (d.cards === false) stepTwo(null, null, hand, before); else deal();
  });
}
