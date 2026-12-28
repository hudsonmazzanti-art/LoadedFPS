// In-game HUD. update(s) runs every frame: everything is diffed and per-frame motion is transform/opacity only.
import { HEROES } from '../heroes/index.js';
import { SYMBOLS, SYMBOL_IDS, WEAPONS } from '../config.js';
import { el, $, $$, fmt, mult, anim, bulbs, esc, calm, SPRING, OUT, IN } from './dom.js';
import { I } from './icons.js';
import { miniSVG } from './cardart.js';
import { gunSVG } from './gunart.js';
import { chipGuy, bossArt, star } from './mascot.js';
import { ENEMIES } from '../config.js';
import { charmSVG } from './charmart.js';
import { symCanvas, stripCanvas, stripY } from './sym.js';

const EFF = { burn: 'cherry', shock: 'bell', ricochet: 'clover', blast: 'bar', crit: 'gem' };
export function createHud(root, play) {
  const hud = el(`<div class="hud" hidden>
    <div class="h-low"></div><div class="h-frenzy">${bulbs(26, 6)}</div>
    <div class="h-hp"><div class="hp-row">${I.heart}<b class="num hp-n">100</b><span class="hp-max">100</span></div><div class="bar hp-bar"><i class="lag"></i><i class="fill"></i></div><div class="h-dash"></div></div>
    <div class="h-side"><div class="h-info"><div class="h-wave"><b></b><span></span></div><div class="h-mod"></div></div><div class="h-hand"><div class="hh-cards"></div><div class="hh-name"><span></span><b class="num"></b></div></div></div>
    <div class="h-top"><div class="h-pot">${I.chip}<b class="num pot-n">0</b><b class="num ride"></b></div>
      <div class="h-heat"><span class="ht-ic">${I.flame}</span><b class="num ht-n">1</b><div class="bar"><i class="fill"></i></div></div>
      <div class="h-boss"><b></b><div class="bar"><i class="lag"></i><i class="fill"></i></div><p class="bs-t"></p></div></div>
    <div class="h-cross"><i></i><i></i><i></i><i></i><u></u></div><div class="h-cue" aria-live="off"></div><svg class="h-way" viewBox="-30 -30 60 60" aria-hidden="true"><path d="M-22-9H2V-22L25 0 2 22V9H-22z"/></svg><div class="h-hits"></div><div class="h-hurt"></div>
    <div class="h-hero"></div><div class="h-prompt"></div>
    <div class="h-gun"><div class="h-eff"></div><div class="h-reels">${bulbs(17, 5)}<div class="rl"></div><div class="rl"></div><div class="rl"></div>
      <div class="h-ammo"><b class="num"></b><span class="num"></span></div><div class="bar am-bar"><i class="fill"></i></div></div><div class="h-weap"><b></b><span class="h-second"></span></div></div>
  </div>`);
  root.append(hud);
  const q = s => $(hud, s), c = {};
  const E = { hpN: q('.hp-n'), hpM: q('.hp-max'), hpF: q('.hp-bar .fill'), hpL: q('.hp-bar .lag'), hp: q('.h-hp'), low: q('.h-low'), dash: q('.h-dash'), pot: q('.h-pot'), potN: q('.pot-n'), ride: q('.ride'), heat: q('.h-heat'), heatN: q('.ht-n'), heatF: q('.h-heat .fill'),
    wave: q('.h-wave b'), left: q('.h-wave span'), mod: q('.h-mod'), boss: q('.h-boss'), bossN: q('.h-boss b'), bossF: q('.h-boss .fill'), bossL: q('.h-boss .lag'), bossT: q('.bs-t'), cue: q('.h-cue'), way: q('.h-way'), cross: q('.h-cross'), ticks: $$(hud, '.h-cross i'), prompt: q('.h-prompt'), eff: q('.h-eff'),
    reels: q('.h-reels'), rl: $$(hud, '.rl'), am: q('.h-ammo b'), mag: q('.h-ammo span'), amF: q('.am-bar .fill'), weap: q('.h-weap b'), second: q('.h-second'), hand: q('.h-hand'), handC: q('.hh-cards'), handN: q('.hh-name span'), handM: q('.hh-name b'), frenzy: q('.h-frenzy') };
  const strips = E.rl.map(r => { const s = stripCanvas(); r.append(s); r.append(el('<em></em>')); return s; });
  const effs = {};
  for (const k in EFF) { const n = el(`<div class="eff" style="--c:${SYMBOLS[EFF[k]].color}" hidden><b>${SYMBOLS[EFF[k]].effect}</b><span class="num"></span></div>`); n.prepend(symCanvas(EFF[k], 30)); E.eff.append(n); effs[k] = n; }
  // pooled hit markers and hurt arcs
  const hits = Array.from({ length: 5 }, () => { const n = el('<svg class="hitm" viewBox="-30 -30 60 60"><path d="M-24-24L-10-10M24-24L10-10M-24 24L-10 10M24 24L10 10"/></svg>'); q('.h-hits').append(n); return n; });
  const hurts = Array.from({ length: 5 }, () => { const n = el('<svg class="hurta" viewBox="-100 -100 200 200"><path d="M-52-76Q0-110 52-76L40-62Q0-88-40-62z"/></svg>'); q('.h-hurt').append(n); return n; });
  const warns = Array.from({ length: 3 }, () => { const n = el('<svg class="warna" viewBox="-100 -100 200 200"><path d="M0-97L15-72H-15z"/><path d="M-3-92h6l-1 10h-4z" class="i"/><circle cy="-78" r="2.6" class="i"/></svg>'); q('.h-hurt').append(n); return n; });
  let hi = 0, ui = 0, pot = 0, dashEls = [], tDash = null, touch = null, lagHp = 1, lagBoss = 1, last = 0;
  const set = (k, v) => c[k] !== v && ((c[k] = v), true);
  const sx = (n, k, v) => { v = Math.max(0, Math.min(1, v || 0)); v = Math.round(v * 250) / 250; if (set(k, v)) n.style.transform = `scaleX(${v})`; };
  const bump = (n, k = 1.18) => anim(n, [{ transform: `scale(${k})` }, { transform: 'scale(1)' }], 260, { easing: SPRING });

  // the gun's name shows for a moment after a swap, then gets out of the way
  const flash = () => q('.h-weap').animate?.([{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { duration: 2200, fill: 'forwards' });

  function update(s) {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000 || .016); last = now;
    const hp = Math.max(0, Math.ceil(s.hp)), hf = s.hp / s.maxHp;
    if (c.hp !== hp) { if (hp < c.hp) anim(E.hp, [{ transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 180); c.hp = hp; E.hpN.textContent = hp; }
    if (set('hpm', s.maxHp)) E.hpM.textContent = Math.round(s.maxHp);
    sx(E.hpF, 'hpf', hf); lagHp = lagHp < hf ? hf : lagHp + (hf - lagHp) * Math.min(1, dt * 3.5); sx(E.hpL, 'hpl', lagHp);
    if (set('hurtc', hf < .35)) E.hp.classList.toggle('crit', hf < .35);
    const low = Math.round((s.low || 0) * (s.beat ?? 1) * 20) / 20; if (set('low', low)) E.low.style.opacity = low;
    // pot rolls up toward the true value
    const tp = Math.floor(s.pot || 0);
    if (tp !== c.potT) { if (tp > (c.potT ?? tp)) bump(E.pot, 1.07); if (c.potT === undefined) pot = tp; c.potT = tp; }
    if (pot !== tp) { pot += (tp - pot) * Math.min(1, dt * 11); if (Math.abs(tp - pot) < .6) pot = tp; const v = Math.round(pot); if (set('potv', v)) E.potN.textContent = fmt(v); } else if (set('potv', tp)) E.potN.textContent = fmt(tp);
    if (set('ride', s.ride)) { E.ride.textContent = mult(s.ride || 1); E.ride.hidden = !(s.ride > 1); }
    if (c.heat !== s.heat) { if (s.heat > (c.heat || 0)) bump(E.heat, 1.22); c.heat = s.heat; E.heatN.textContent = s.heat; E.heat.dataset.l = s.heat >= 8 ? 3 : s.heat >= 4 ? 2 : s.heat >= 2 ? 1 : 0; }
    sx(E.heatF, 'heatf', s.heatFrac);
    if (set('wave', s.wave)) E.wave.innerHTML = `Wave ${s.wave}<small> of 25</small>`;
    if (set('left', s.boss ? 'b' : s.left)) E.left.textContent = s.boss ? '' : s.left > 0 ? s.left + ' left' : 'Clear';
    const mk = s.mod?.name || ''; if (set('mod', mk)) { E.mod.hidden = !mk; if (mk) { E.mod.textContent = mk; E.mod.style.setProperty('--c', s.mod.color); } }
    const bk = s.boss?.name || ''; if (set('boss', bk)) { E.boss.hidden = !bk; lagBoss = 1; hud.classList.toggle('bossy', !!bk); root.classList.toggle('bossing', !!bk); if (bk) { E.bossN.textContent = bk; anim(E.boss, [{ opacity: 0, transform: 'scaleX(.3)' }, { opacity: 1, transform: 'none' }], 600, { easing: SPRING }); } }
    const say = s.boss?.cue || ''; if (set('cue', say)) { E.cue.classList.toggle('on', !!say); hud.classList.toggle('cueing', !!say); if (say) { E.cue.textContent = say; anim(E.cue, [{ transform: 'translate(-50%,0) scale(1.2)' }, { transform: 'translate(-50%,0)' }], 220, { easing: SPRING }); } }
    if (set('asks', !!s.prompt)) hud.classList.toggle('has-prompt', !!s.prompt); if (set('near', !!s.near)) root.classList.toggle('at-sign', !!s.near); if (set('hush', !!s.hush)) hud.classList.toggle('hush', !!s.hush);
    if (set('heroId', s.heroId)) { touch?.classList.toggle('own', s.heroId !== 'lucky'); const d = HEROES[s.heroId]?.hud, x = q('.h-hero'); x.innerHTML = (d?.css ? `<style>${d.css}</style>` : '') + (d?.html || ''); hud.dataset.hero = s.heroId; hud.classList.toggle('blade', s.heroId !== 'lucky' || s.weapon?.id === 'sword'); d?.mount?.(x); }
    if (s.hero) HEROES[s.heroId].hud?.update?.(q('.h-hero'), s.hero, set);
    if (s.boss) { if (set('bst', s.boss.text || '')) { E.bossT.textContent = s.boss.text || ''; E.bossT.hidden = !s.boss.text; if (s.boss.text) anim(E.bossT, [{ transform: 'scale(1.12)' }, { transform: 'none' }], 240, { easing: SPRING }); } if (set('bso', !!s.boss.open)) E.boss.classList.toggle('open', !!s.boss.open); if (set('bsg', !!s.boss.guard)) E.boss.classList.toggle('guard', !!s.boss.guard); sx(E.bossF, 'bf', s.boss.frac); lagBoss += (s.boss.frac - lagBoss) * Math.min(1, dt * 3); sx(E.bossL, 'bl', lagBoss); }
    const sp = Math.round(Math.max(4, s.spread || 0)); if (set('spr', sp)) for (let i = 0; i < 4; i++) E.ticks[i].style.transform = `rotate(${i * 90}deg) translateY(${-sp}px)`;
    const pr = s.prompt || ''; if (set('prompt', pr)) { if (pr) { E.prompt.textContent = pr; anim(E.prompt, [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220); } hud.classList.toggle('prompting', !!pr); }
    const cu = !!(s.canUse ?? pr); if (set('cu', cu)) touch?.classList.toggle('can-use', cu);
    if (s.warn) for (let i = 0; i < 3; i++) { const w = s.warn[i], n = warns[i]; if (set('wo' + i, w.on)) n.classList.toggle('on', !!w.on); if (w.on && set('wa' + i, Math.round(w.a * 40) / 40)) n.style.transform = `rotate(${c['wa' + i]}rad)`; }
    const wy = s.way?.on ? `translate(${Math.round((s.way.x * .5 + .5) * innerWidth)}px,${Math.round((.5 - s.way.y * .5) * innerHeight)}px) rotate(${Math.round(s.way.a * 57.3)}deg)` : ''; if (set('way', wy)) { E.way.style.visibility = wy ? 'visible' : 'hidden'; if (wy) E.way.style.transform = wy; }
    // reels
    for (let i = 0; i < 3; i++) {
      const r = s.reels?.[i]; if (!r) continue;
      const y = Math.round(stripY(r.pos) * 50) / 50; if (set('ry' + i, y)) strips[i].style.transform = `translateY(${y}%)`;
      const on = !!r.stopped; if (c['rs' + i] !== on) { const first = c['rs' + i] === undefined; c['rs' + i] = on; E.rl[i].classList.toggle('spin', !on); if (on && !first) anim(E.rl[i], [{ transform: 'translateY(7px) scaleY(.93)' }, { transform: 'translateY(-3px) scaleY(1.04)' }, { transform: 'none' }], 240); }
      const col = on && r.symbol ? r.symbol : ''; if (set('rc' + i, col)) E.rl[i].style.setProperty('--c', col ? SYMBOLS[col].color : 'transparent');
    }
    if (set('rel', !!s.reloading)) { E.reels.classList.toggle('reloading', !!s.reloading); touch?.classList.toggle('spinning', !!s.reloading); }
    const tg = s.heroId && s.heroId !== 'lucky' ? s.heroTag ?? s.hero?.tag ?? '' : s.reloading ? 'Tap to stop' : s.ammo < s.mag * (s.wave > 2 ? .4 : 1) && !(s.loaded > 0) && s.weapon?.id !== 'sword' ? 'Tap to spin' : ''; if (touch && set('tag', tg && !s.prompt && !s.near ? tg : '')) { const n = $(touch, '.t-reload span'); n.classList.toggle('on', !!c.tag); if (c.tag) n.textContent = c.tag; }
    if (set('ammo', s.ammo)) { E.am.textContent = s.ammo; E.am.classList.toggle('low', s.ammo <= Math.max(1, s.mag * .25)); }
    if (set('mag', s.mag)) E.mag.textContent = '/' + s.mag;
    sx(E.amF, 'amf', s.ammo / s.mag);
    if (set('weap', s.weapon?.id)) { const bl = s.weapon?.id === 'sword'; hud.classList.toggle('blade', bl || s.heroId !== 'lucky'); touch?.classList.toggle('blade', bl); E.weap.textContent = s.weapon?.name || ''; flash(); }
    const sk = s.second?.id || ''; if (set('second', sk)) { E.second.innerHTML = sk ? gunSVG(sk) : ''; touch?.classList.toggle('can-swap', !!sk); }
    for (const k in EFF) { const v = s.effects?.[k] | 0; if (set('e' + k, v)) { const n = effs[k]; n.hidden = !v; if (v) { n.lastChild.textContent = v; bump(n, 1.3); } } }
    // hand
    const hk = s.cards?.length ? s.cards.map(x => x.id).join() : ''; if (set('hand', hk)) { E.hand.classList.toggle('none', !hk); E.handC.innerHTML = (s.cards || []).map(x => `<div class="mc">${miniSVG(x)}</div>`).join(''); }
    if (set('hplain', !(s.hand?.mult > 1))) E.hand.classList.toggle('plain', c.hplain); if (set('hname', s.hand?.name)) E.handN.textContent = s.hand?.name || '';
    if (set('hmult', s.hand?.mult)) E.handM.textContent = mult(s.hand?.mult || 1);
    // dash pips
    if (set('dm', s.dashMax | 0)) { const h = '<i><u></u></i>'.repeat(c.dm); E.dash.innerHTML = h; if (tDash) tDash.innerHTML = h; dashEls = [$$(E.dash, 'u'), tDash ? $$(tDash, 'u') : []]; for (let i = 0; i < 6; i++) delete c['d' + i]; }
    for (let i = 0; i < c.dm; i++) { const v = Math.round(Math.max(0, Math.min(1, s.dash - i)) * 24) / 24; if (set('d' + i, v)) for (const l of dashEls) if (l[i]) { l[i].style.transform = `scaleX(${v})`; l[i].style.opacity = v < 1 ? .55 : 1; } }
    const ld = s.loaded > 0; if (set('loaded', ld)) { hud.classList.toggle('loaded', ld); E.weap.textContent = ld ? 'Loaded!' : s.weapon?.name || ''; if (ld) flash(); if (ld) bump(E.reels, 1.15); }
    if (ld) sx(E.amF, 'amf', s.loaded);
  }
  return {
    root: hud, update,
    bindTouch(t, dash) { touch = t; tDash = dash; delete c.dm; },
    show() { hud.hidden = false; }, hide() { hud.hidden = true; root.classList.remove('bossing'); hud.classList.remove('bossy'); hud.classList.remove('cueing'); E.cue.classList.remove('on'); for (const k in c) delete c[k]; },
    hit(kind) {
      const n = hits[hi++ % hits.length], k = kind === 'kill' ? 1.5 : kind === 'head' ? 1.25 : kind === 'crit' ? 1.15 : .9; n.setAttribute('class', 'hitm ' + kind);
      anim(n, [{ transform: `scale(${k * 1.5}) rotate(${kind === 'kill' ? 45 : 0}deg)`, opacity: 1 }, { transform: `scale(${k * .8}) rotate(${kind === 'kill' ? 45 : 0}deg)`, opacity: 1, offset: .35 }, { transform: `scale(${k}) rotate(${kind === 'kill' ? 45 : 0}deg)`, opacity: 0 }], kind === 'kill' ? 380 : 230);
    },
    hurt(a, s = 1) {
      const n = hurts[ui++ % hurts.length], r = `rotate(${a}rad)`, o = Math.min(1, .45 + s * .55);
      anim(n, [{ transform: r + ' scale(1.25)', opacity: o }, { transform: r + ' scale(1)', opacity: o, offset: .2 }, { transform: r + ' scale(1)', opacity: 0 }], 900, { easing: 'ease-out' });
    },
  };
}

// ---------------------------------------------------------------- touch controls
export function createTouch(root) {
  const b = (k, label) => `<button type="button" class="t-btn t-${k}" aria-label="${label}" tabindex="-1">${I[k]}</button>`;
  const t = el(`<div class="touch" hidden><div class="t-zone t-move"><div class="t-stick"><i></i><div class="t-knob"></div></div></div><div class="t-zone t-look"></div>
    <button type="button" class="t-reload" aria-label="Reload, or stop a reel" tabindex="-1"><i></i><i></i><i></i><i></i><span></span></button>${b('fire', 'Fire')}${b('jump', 'Jump')}${b('dash', 'Dash')}${b('swap', 'Swap gun')}${b('use', 'Use')}<button type="button" class="t-pause" aria-label="Pause" tabindex="-1">${I.pause}</button></div>`);
  $(t, '.t-dash').append(el('<span class="t-pips"></span>'));
  root.append(t);
  const o = { root: t }; for (const k of ['move', 'look', 'stick', 'knob', 'fire', 'reload', 'jump', 'dash', 'swap', 'use', 'pause']) o[k] = $(t, '.t-' + k);
  // Thumb layout is worked out around the gun's reel drums, which are themselves the reload button.
  let rect = null; const probe = el('<div style="position:absolute;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)"></div>'); t.append(probe);
  o.scale = 1.1; o.showFire = false;
  // Only the reload button moves (boss fights shrink the gun); thumbs keep their other buttons where they were.
  o.reels = r => { const s = o.reload.style, P = 14; o.small = r; s.left = Math.round(r.x - P) + 'px'; s.top = Math.round(r.y - P) + 'px'; s.width = Math.round(r.w + P * 2) + 'px'; s.height = Math.round(r.h + P * 2) + 'px'; };
  o.layout = r => {
    if (r) rect = { x: r.x, y: r.y, w: r.w, h: r.h, W: innerWidth, H: innerHeight, prop: !!r.prop };
    const W = innerWidth, H = innerHeight, land = W > H, cs = getComputedStyle(probe), sr = parseFloat(cs.paddingRight) || 0, sb = parseFloat(cs.paddingBottom) || 0, sl = parseFloat(cs.paddingLeft) || 0;
    let R = rect && rect.W === W && rect.H === H ? rect : land ? { x: W * .62, y: H * .7, w: H * .44, h: H * .26 } : { x: W * .33, y: H * .68, w: W * .48, h: H * .166 };
    if (!land && rect?.prop) { const w = Math.min(R.w, W * .5), b = Math.min(R.y + R.h, H * .775), y = Math.min(R.y, b - 100); R = { x: R.x + (R.w - w) / 2, y, w, h: b - y }; } // big props in the hands may reach under the buttons: thumbs come first
    const L = root.classList.contains('lefty'), P = 14, M = 16, GAP = 18, k = o.scale, rl = o.reload.style, setv = (a, b) => root.style.setProperty(a, Math.round(b) + 'px');
    // work as if right-handed, mirror at the end
    const D = { x: L ? W - R.x - R.w : R.x, y: R.y, w: R.w, h: R.h }, mr = L ? sl : sr, ml = L ? sr : sl, toRect = (x, y) => Math.hypot(x - Math.max(D.x, Math.min(D.x + D.w, x)), y - Math.max(D.y, Math.min(D.y + D.h, y)));
    if (r) o.small = null; o.reels(o.small || R);
    // resting stick: as big as fits in the corner without touching the drums (it grows to full size under the thumb)
    let sR = land ? 75 : 75 - Math.max(0, o.scale - 1) * 62; /* bigger buttons borrow from the resting ring */ const sm = land ? 16 : 10; while (sR > 46 && toRect(ml + sm + sR, H - sb - sm - sR) < sR + 4) sR -= 2; const sx = ml + sm + sR, sy = H - sb - sm - sR;
    setv('--stick', sR * 2); setv('--sx', sx); setv('--sy', H - sy);
    // buttons: each takes the free spot nearest the thumb corner. Beside or above the drums they hug the edge, so the middle right stays empty for looking.
    // If the asked size does not fit, all of them shrink together until it does.
    const want = [['jump', 76], ['dash', 76], ['swap', 58], ['use', 70]]; if (o.showFire) want.splice(0, 2, ['fire', 92], ['dash', 76], ['jump', 76]);
    const pz = { x: L && !land ? -99 : W - mr - 44, y: (parseFloat(cs.paddingTop) || 0) + 40 }; // pause button
    const cx = W - mr - M, cy = H - sb - M, top = land ? 80 : H * .42, clear = Math.min(110, H * .2, W * .18); let placed;
    const solve = f => {
      const out = [];
      for (const [n, base] of want) {
        const q = Math.max(n === 'swap' ? 48 : 52, base * f) / 2; let best = 1e9, hit = null;
        if (n === 'swap' && o.showFire && !land) { let y = sy - sR - 100 - q; while (y > top && toRect(ml + M + q, y) < q + 7) y -= 4; out.push({ n, x: ml + M + q, y, q }); continue; } // left edge, above the ammo
        for (let y = cy - q; y >= top + q; y -= 3) for (let x = cx - q; x > W * .45; x -= 3) {
          if (y - q < D.y + D.h && cx - q - x > (land ? q * 2 + GAP + 6 : 0)) break;
          const d = Math.hypot(cx - x, cy - y) + (n === 'swap' || n === 'use' ? (cx - q - x) * 2 : 0); if (d >= best) continue;
          if (toRect(x, y) < q + 7 || Math.hypot(x - sx, y - sy) < q + sR + 12 || Math.hypot(x - W / 2, y - H / 2) < q + clear || Math.hypot(x - pz.x, y - pz.y) < q + 28 + GAP + 1 || out.some(p => Math.hypot(p.x - x, p.y - y) < p.q + q + GAP + 1)) continue; best = d; hit = { n, x, y, q };
        }
        if (!hit) return null; out.push(hit);
      }
      return out;
    };
    // On portrait prefer the two main buttons side by side under the drums, even if that costs a little size.
    for (let f = k; f > .5; f -= .03) { if (placed && (land || f < .9)) break; const t = solve(f), low = t && (land || (t[0].y > D.y + D.h && t[1].y > D.y + D.h)); if (t && (!placed || low)) placed = t; if (low) break; }
    placed ||= want.map(([n], i) => ({ n, x: cx - 26, y: cy - 26 - i * 70, q: 26 }));
    for (const p of placed) { const b = o[p.n].style, z = Math.round(p.q * 2); b.left = Math.round((L ? W - p.x : p.x) - p.q) + 'px'; b.top = Math.round(p.y - p.q) + 'px'; b.width = b.height = z + 'px'; b.fontSize = Math.round(z * .52) + 'px'; }
    // ammo: between stick and drums on landscape, above the stick on portrait
    let gx, gb, px, pb, pw; const useW = Math.max(...placed.filter(p => p.y < D.y && p.x > W / 2).map(p => p.q * 2), 0) + M + 12;
    if (land) { const a = sx + sR, b = D.x - P; gx = (a + b) / 2; gb = 14 + sb; px = gx; pw = Math.max(180, b - a - 20); pb = 96 + sb; }
    else { gx = Math.max(ml + 62, Math.min(sx, D.x - 58)); gb = H - (sy - sR) + 10; px = W / 2; pw = Math.min(W - useW * 2, 420); pb = H - (D.y - P - 36); if (gx + 46 > D.x - P + 6 && H - gb > D.y) { gx = ml + 54; } }
    setv('--gx', L ? W - gx : gx); setv('--gb', gb); setv('--px', L ? W - px : px); setv('--pb', pb); setv('--pw', pw);
    setv('--dx', rect && rect.W === W ? Math.min(W / 2, R.x - P - 158) : W / 2); // desktop widget steps aside for the drums
  };
  addEventListener('resize', () => o.layout());
  return o;
}

// ---------------------------------------------------------------- pop-ups over gameplay
export function createPops(root, play) {
  const lay = el('<div class="pops" aria-live="polite"><div class="p-col"><div class="p-toasts"></div></div></div>'); root.append(lay);
  const live = new Set(), col = $(lay, '.p-col'), toasts = $(lay, '.p-toasts'); let wheeling = false, held = null, heldT = []; const add = n => col.insertBefore(n, toasts);
  const kill = (n, ms) => { const t = setTimeout(() => { live.delete(n); n.remove(); }, ms); n._t = t; live.add(n); return n; };
  const swap = cls => { for (const n of [...live]) if (n.classList.contains(cls)) { clearTimeout(n._t); live.delete(n); n.remove(); } };
  const inOut = (n, a, ms) => anim(n, [{ ...a, opacity: 0, easing: SPRING }, { transform: 'none', opacity: 1, offset: 260 / ms, easing: 'linear' }, { transform: 'none', opacity: 1, offset: 1 - 200 / ms, easing: IN }, { ...a, opacity: 0 }], ms, { duration: ms, easing: 'linear', fill: 'both' });
  const api = {
    layer: lay,
    // the wheel owns the top of the screen: pop-ups move under it, wave titles are dropped, boss names wait
    wheel(on, y) { wheeling = on; root.classList.toggle('wheeling', on); if (on) lay.style.setProperty('--wy', y + 'px'); else { if (held) { const h = held; held = null; api.announce(...h); } const q = heldT; heldT = []; for (const x of q) api.toast(...x); } },
    clear() { held = null; heldT = []; for (const w of [...lay.querySelectorAll('.wheel')]) w.remove(); if (wheeling) api.wheel(false); for (const n of [...live]) { clearTimeout(n._t); n.remove(); } live.clear(); },
    toast(text, tone = 'info') {
      if (root.classList.contains('bossing')) return; // boss fights keep the screen clear
      if (wheeling) { heldT = heldT.filter(x => x[0] !== text).slice(-1); heldT.push([text, tone]); return; }
      for (const n of [...toasts.children]) if (n.textContent === text) { clearTimeout(n._t); live.delete(n); n.remove(); }
      while (toasts.children.length) { const n = toasts.firstElementChild; clearTimeout(n._t); live.delete(n); n.remove(); }
      const n = kill(el(`<div class="toast ${tone}">${esc(text)}</div>`), 1900); toasts.append(n); inOut(n, { transform: 'translateY(14px) scale(.85)' }, 1900);
    },
    announce(title, sub = '', tone = 'info') {
      if (wheeling) { if (tone === 'bad') held = [title, sub, tone]; return; }
      swap('announce'); const boss = Object.values(ENEMIES).some(e => e.boss && e.name === title), ms = boss ? 2300 : 2100, wave = /^wave \d+$/i.test(title);
      const n = kill(el(boss ? `<div class="announce versus"><div class="vs-l"><div>${chipGuy('point', { legs: false })}</div></div><div class="vs-r"><div>${bossArt(title)}</div></div><i class="vs-s">vs</i><div class="vs-t"><span>Now showing</span><b>${esc(title)}</b></div></div>`
        : `<div class="announce card-t ${tone}">${star()}<div>${wave ? '<em>Presenting</em>' : ''}<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>${star()}</div>`), ms); add(n);
      if (boss) { inOut(n, { transform: 'scale(.96)' }, ms); anim($(n, '.vs-l'), [{ transform: 'translateX(-100%)' }, { transform: 'none' }], 380); anim($(n, '.vs-r'), [{ transform: 'translateX(100%)' }, { transform: 'none' }], 380); anim($(n, '.vs-s'), [{ transform: 'scale(3.2) rotate(-40deg)', opacity: 0 }, { transform: 'scale(1) rotate(-8deg)', opacity: 1 }], 340, { delay: 260, fill: 'backwards', easing: SPRING }); }
      else { inOut(n, { transform: 'translateY(-26px) rotate(-5deg) scale(.7)' }, ms); $$(n, '.star').forEach((x, i) => anim(x, [{ transform: 'scale(0) rotate(-160deg)' }, { transform: 'none' }], 480, { delay: 160 + i * 90, fill: 'backwards', easing: SPRING })); }
    },
    machine({ reels, title, tone = 'gold' }) {
      swap('machine'); const n = kill(el(`<div class="machine ${tone}">${bulbs(18, 6)}<div class="m-r">${reels.map(() => '<span></span>').join('')}</div><b>${esc(title)}</b></div>`), 1700); add(n);
      $$(n, '.m-r span').forEach((s, i) => { const k = symCanvas(reels[i], 60); s.append(k); anim(k, [{ transform: 'translateY(-130%)' }, { transform: 'translateY(8%)', offset: .75 }, { transform: 'none' }], 240 + i * 150); });
      inOut(n, { transform: 'translateY(-30px) scale(.8)' }, 1700);
    },
    countdown(v) { swap('count'); const n = kill(el(`<div class="count num">${v > 0 ? v : 'Go'}</div>`), 820); lay.append(n); anim(n, [{ transform: 'scale(2.1)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .3 }, { transform: 'scale(.94)', opacity: 1, offset: .75 }, { transform: 'scale(.5)', opacity: 0 }], 800, { fill: 'both' }); },
    jackpot({ tier = 'pair', symbol = 'cherry', title = '', sub = '' }) {
      swap('jack'); const col = SYMBOLS[symbol]?.color || '#f3b63a', big = tier !== 'pair'; if (big) swap('announce'); const ms = tier === 'mega' ? 1400 : big ? 1300 : 1000, id = SYMBOLS[symbol] ? symbol : 'cherry';
      const n = kill(el(`<div class="jack ${tier}" style="--c:${col}">${big ? `<div class="j-rays"></div>${bulbs(24, 9)}` : ''}<div class="j-t"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div></div>`), ms + 40);
      if (big) lay.append(n); else add(n);
      const t = $(n, '.j-t');
      if (!big) { t.prepend(symCanvas(id, 40), symCanvas(id, 40)); inOut(n, { transform: 'scale(.6)' }, ms); return; }
      const r = $(n, '.j-rays'), cv = rays(tier === 'mega' ? ['#e2ad45', '#c4412f'] : ['#c4412f', '#f3e3bf']); r.append(cv);
      anim(cv, [{ transform: 'scale(1.5) rotate(0deg)' }, { transform: 'scale(1) rotate(14deg)', offset: .3 }, { transform: 'scale(1.06) rotate(30deg)' }], ms, { easing: 'linear' });
      anim(n, [{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .78 }, { opacity: 0 }], ms, { easing: 'linear', fill: 'both' });
      anim(t, [{ transform: 'scale(.2) rotate(-9deg)' }, { transform: 'scale(1.12) rotate(-3deg)', offset: .22 }, { transform: 'scale(1) rotate(-3deg)', offset: .36 }, { transform: 'scale(1.03) rotate(-3deg)' }], ms, { fill: 'both' });
      if (calm()) return;
      for (let i = 0; i < (tier === 'mega' ? 14 : 10); i++) { // symbols rain down the sides, centre stays clear
        const s = symCanvas(id, 58, 'j-s'), left = i % 2, x = (left ? 2 : 80) + (i * 37 % 11); s.style.left = x + '%'; n.insertBefore(s, t);
        const a = (i * 73 % 90) - 45; anim(s, [{ transform: `translateY(-90px) rotate(${a}deg)` }, { transform: `translateY(${innerHeight + 90}px) rotate(${a + (left ? 160 : -160)}deg)` }], 700 + (i * 131 % 420), { delay: i * 45, easing: 'cubic-bezier(.4,.1,.8,.7)', fill: 'both' });
      }
    },
  };
  return api;
}
// Sunburst ring with an open middle, painted once then only rotated. One jackpot shows at a time, so the picture is kept and used again.
const burst = {};
function rays([a, b]) {
  if (burst[a]) return burst[a]; const c = burst[a] = document.createElement('canvas'), S = c.width = c.height = 720, x = c.getContext('2d'), N = 28; x.translate(S / 2, S / 2);
  for (let i = 0; i < N; i++) { const w = Math.PI / N, t = i * 2 * w, r0 = S * (i % 2 ? .2 : .235); x.fillStyle = i % 2 ? a : b; x.beginPath(); x.moveTo(Math.cos(t) * r0, Math.sin(t) * r0); x.lineTo(Math.cos(t - w * .55) * S * .5, Math.sin(t - w * .55) * S * .5); x.lineTo(Math.cos(t + w * .55) * S * .5, Math.sin(t + w * .55) * S * .5); x.closePath(); x.fill(); x.lineWidth = 4; x.strokeStyle = '#211510'; x.stroke(); }
  return c;
}
