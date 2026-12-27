// UI entry. Load src/fonts.css and src/ui.css alongside this module.
import { el, anim, calm, wait } from './ui/dom.js';
import { createHud, createTouch, createPops } from './ui/hud.js';
import { spinWheel } from './ui/wheel.js';
import { between } from './ui/between.js';
import * as S from './ui/screens.js';

export function createUI(rootEl, { play: rawPlay } = {}) {
  const play = (n, o) => { try { rawPlay?.(n, o); } catch {} };
  const root = el('<div class="ui"></div>'), layer = el('<div class="screens"></div>'), black = el('<div class="fade"></div>');
  rootEl.append(root);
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
    setting(k, v) { if (k === 'leftHanded') { root.classList.toggle('lefty', !!v); touch.layout(); } if (k === 'reduceFlash') root.classList.toggle('calm', !!v); },
  };
  // One listener for every screen. Keys a screen uses never reach the game underneath.
  addEventListener('keydown', e => { kbd = true; root.classList.add('kbd'); if (!cur || e.ctrlKey || e.metaKey || e.altKey) return; if (cur.key?.(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('pointerdown', () => { kbd = false; root.classList.remove('kbd'); }, true);
  const press = el => { el.addEventListener('pointerdown', () => el.classList.add('down')); for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) el.addEventListener(t, () => el.classList.remove('down')); };
  press(touch.pause); touch.layout();

  const compact = () => root.classList.toggle('compact', root.classList.contains('touching') || innerWidth < 620 || innerHeight < 520); compact(); addEventListener('resize', compact);

  return {
    root, touch,
    setTouch(v) { touch.root.hidden = !v; root.classList.toggle('touching', !!v); compact(); },
    setDevice(d) { device = d; root.dataset.device = d; },
    setReelRect(r) { touch.layout(r); }, // the gun's drums on screen, css px
    title(d) { pops.clear(); if (d.settings) for (const k of ['leftHanded', 'reduceFlash']) ctx.setting(k, d.settings[k]); S.title(ctx, d); },
    shop: d => S.shop(ctx, d), settings: d => S.settings(ctx, d), how: d => S.how(ctx, d), pause: d => S.pause(ctx, d),
    results: d => { pops.clear(); return S.results(ctx, d); }, between: d => { pops.clear(); return between(ctx, d); },
    hideAll() { if (cur) ctx.close(cur.node); },
    showHud: hud.show, hideHud() { hud.hide(); pops.clear(); }, hud: hud.update, hit: hud.hit, hurtFrom: hud.hurt,
    toast: pops.toast, announce: pops.announce, jackpot: pops.jackpot, machine: pops.machine, countdown: pops.countdown,
    wheel: d => spinWheel(pops.layer, play, d, pops.wheel),
    setLeftHanded: v => ctx.setting('leftHanded', v),
    async fade(v) { black.style.pointerEvents = v ? 'auto' : 'none'; const a = +getComputedStyle(black).opacity, b = v ? 1 : 0; black.style.opacity = b; anim(black, [{ opacity: a }, { opacity: b }], 260, { easing: 'linear' }); await wait(calm() ? 180 : 300); },
  };
}
