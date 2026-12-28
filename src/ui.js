// UI entry. Load src/fonts.css and src/ui.css alongside this module.
import { installInk } from './ui/ink.js';
import { el, anim, calm, wait } from './ui/dom.js';
import { createHud, createTouch, createPops } from './ui/hud.js';
import { spinWheel, wheelDisc } from './ui/wheel.js';
import { between } from './ui/between.js';
import { cardTable } from './ui/table.js';
import { pickItem, trader } from './ui/pick.js';
import * as S from './ui/screens.js';
import * as CR from './ui/career.js';
import { book } from './ui/book.js';

export function createUI(rootEl, { play: rawPlay } = {}) {
  const play = (n, o) => { try { rawPlay?.(n, o); } catch {} };
  const root = el('<div class="ui"></div>'), layer = el('<div class="screens"></div>'), black = el('<div class="fade"></div>');
  rootEl.append(root); installInk(root);
  const hud = createHud(root, play), pops = createPops(root, play), touch = createTouch(root); hud.bindTouch(touch.root, touch.dash.querySelector('.t-pips'));
  root.append(layer, black);
  let cur = null, device = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse', kbd = false;
  root.dataset.device = device;

  const leave = c => {
    if (!c) return; c.off?.(); c.node.inert = true; c.node.querySelector('#gun-preview')?.removeAttribute('id'); c.node.classList.add('out');
    if (calm()) c.node.remove(); else { anim(c.node, [{ opacity: 1 }, { opacity: 0 }], 170, { fill: 'forwards' }); setTimeout(() => c.node.remove(), 170); }
  };
  const ctx = {
    play, mem: {}, kbd: () => kbd, device: () => device,
    mount(node, key, off) { leave(cur); cur = { node, key, off }; root.classList.add('has-screen'); layer.append(node); if (!calm()) anim(node, [{ opacity: 0 }, { opacity: 1 }], node.classList.contains('between') ? 90 : 200); },
    close(node) { if (cur?.node === node) { leave(cur); cur = null; root.classList.remove('has-screen'); } },
    focus(n) { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; n?.focus({ preventScroll: true }); },
    setting(k, v) { if (k === 'leftHanded') { root.classList.toggle('lefty', !!v); touch.layout(); } if (k === 'buttonSize') { touch.scale = Math.min(1.4, Math.max(.8, +v || 1)); touch.layout(); } if (k === 'fireButton') { touch.showFire = !!v; root.classList.toggle('no-fire', !v); touch.layout(); } if (k === 'reduceFlash') root.classList.toggle('calm', !!v); },
  };
  // One listener for every screen. Keys a screen uses never reach the game underneath.
  addEventListener('keydown', e => { kbd = true; root.classList.add('kbd'); if (!cur || e.ctrlKey || e.metaKey || e.altKey) return; if (cur.key?.(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('pointerdown', () => { kbd = false; root.classList.remove('kbd'); }, true);
  const press = el => { el.addEventListener('pointerdown', () => el.classList.add('down')); for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) el.addEventListener(t, () => el.classList.remove('down')); };
  press(touch.pause); ctx.setting('fireButton', false);
  // Iris wipe: a round hole in a black sheet closes on the middle of the frame, hesitates, then shuts.
  let hole = 1, irisId = 0;
  const iris = k => { hole = k; const r = k * (Math.hypot(innerWidth, innerHeight) / 2 + 8); black.style.background = k <= 0 ? '#120b08' : `radial-gradient(circle at 50% 50%,transparent ${r.toFixed(1)}px,#211510 ${(r + 1.5).toFixed(1)}px)`; };

  const compact = () => root.classList.toggle('compact', root.classList.contains('touching') || innerWidth < 620 || innerHeight < 520); compact(); addEventListener('resize', compact);

  return {
    root, touch,
    setTouch(v) { touch.root.hidden = !v; root.classList.toggle('touching', !!v); compact(); },
    setDevice(d) { device = d; root.dataset.device = d; },
    setReelRect(r, only) { only ? touch.reels(r) : touch.layout(r); }, // the gun's drums on screen, css px
    title(d) { pops.clear(); if (d.settings) for (const k of ['leftHanded', 'reduceFlash']) ctx.setting(k, d.settings[k]); S.title(ctx, d); },
    shop: d => S.shop(ctx, d), heroes: d => CR.heroes(ctx, d), jobs: d => CR.jobs(ctx, d), book: d => book(ctx, d), settings: d => S.settings(ctx, d), how: d => S.how(ctx, d), pause: d => S.pause(ctx, d),
    results: d => { pops.clear(); return S.results(ctx, d); }, between: d => { pops.clear(); return between(ctx, d); },
    table: d => { pops.clear(); return cardTable(ctx, d); }, pick: d => { pops.clear(); return pickItem(ctx, d); }, trader: d => { pops.clear(); return trader(ctx, d); },
    hideAll() { if (cur) ctx.close(cur.node); },
    showHud: hud.show, hideHud() { hud.hide(); pops.clear(); }, hud: hud.update, hit: hud.hit, hurtFrom: hud.hurt,
    toast: pops.toast, announce: pops.announce, jackpot: pops.jackpot, machine: pops.machine, countdown: pops.countdown,
    wheelReady: m => wheelDisc(m), wheel: d => spinWheel(pops.layer, play, d, pops.wheel),
    setTouchScale: n => ctx.setting('buttonSize', n), setFireButton: v => ctx.setting('fireButton', v),
    setLeftHanded: v => ctx.setting('leftHanded', v),
    async fade(v) {
      const id = ++irisId, from = hole, T = calm() ? 0 : v ? 560 : 520, t0 = performance.now(); black.style.pointerEvents = v ? 'auto' : 'none'; black.style.opacity = 1;
      const f = now => { if (id !== irisId) return; const k = Math.min(1, Math.max(0, (now - t0) / T)); iris(v ? (k < .6 ? from + (.13 - from) * (1 - Math.pow(1 - k / .6, 3)) : k < .74 ? .13 : .13 * (1 - (k - .74) / .26)) : from + (1 - from) * k * k * k); if (k < 1) requestAnimationFrame(f); };
      if (T) requestAnimationFrame(f); await wait(T + 20); if (id !== irisId) return; iris(v ? 0 : 1); if (!v) black.style.opacity = 0;
    },
  };
}
