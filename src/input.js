// Mouse + keyboard, touch and gamepad, reduced to one small state object.
export function createInput(canvas, ui, settings) {
  const st = { mx: 0, mz: 0, lookX: 0, lookY: 0, fire: false, firePressed: false, jump: false, jumpHeld: false, dash: false, reload: false, swap: false, use: false, pause: false, device: matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse', active: false, locked: false, pad: false, dashX: null, dashZ: 0 };
  const keys = new Set(), T = ui.touch;
  const setDev = d => { if (st.device !== d) { st.device = d; ui.setDevice(d); ui.setTouch(d === 'touch' && st.active); } };
  const clear = () => { keys.clear(); st.jumpHeld = false; st.fire = false; st.mx = st.mz = 0; st.lookX = st.lookY = 0; mv = null; for (const l of looks.values()) looks.clear(); steer = null; lead.x = lead.y = owe.x = owe.y = 0; dropStick(); };
  let mv = null, noLock = false, steer = null; const looks = new Map(), lead = { x: 0, y: 0 }, owe = { x: 0, y: 0 };
  const dash = () => { st.dash = true; st.dashX = st.mx; st.dashZ = st.mz; }, buzz = ms => { if (settings.vibrate !== false) try { navigator.vibrate?.(ms); } catch {} };

  // ---- mouse + keys
  const lock = () => {
    if (st.device !== 'mouse' || !canvas.requestPointerLock) return;
    try { const p = canvas.requestPointerLock(); p?.catch?.(e => { if (e?.name !== 'InUseAttributeError' && e?.name !== 'AbortError') noLock = e?.name === 'SecurityError' || e?.name === 'NotSupportedError' || e?.name === 'WrongDocumentError'; }); } catch { noLock = true; }
  };
  document.addEventListener('pointerlockchange', () => {
    const was = st.locked; st.locked = document.pointerLockElement === canvas; if (st.locked) noLock = false;
    if (was && !st.locked && st.active) st.pause = true;
  });
  addEventListener('mousemove', e => {
    if (!st.active || st.device !== 'mouse') return;
    if (!st.locked && document.pointerLockElement !== canvas && !noLock && canvas.requestPointerLock && !dragLook) return;
    // browsers occasionally report one huge bogus delta right after locking
    if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
    st.pad = false; st.lookX += e.movementX * .0022 * settings.sens; st.lookY += e.movementY * .0022 * settings.sens;
  });
  let dragLook = false;
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') { setDev('touch'); return; }
    setDev('mouse');
    if (!st.active) return;
    if (!st.locked) { lock(); if (e.button === 2) dragLook = true; if (!noLock) { setTimeout(() => { if (!st.locked && st.active) noLock = true; }, 700); return; } }
    if (e.button === 0) { st.fire = true; st.firePressed = true; }
    if (e.button === 2) dash();
  });
  addEventListener('pointerup', e => { if (e.pointerType === 'mouse') { if (e.button === 0) st.fire = false; dragLook = false; } });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('wheel', () => { if (st.active) st.swap = true; }, { passive: true });
  addEventListener('keydown', e => {
    if (!st.active) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      setDev('mouse');
      switch (e.code) {
        case 'Space': st.jump = st.jumpHeld = true; break;
        case 'ShiftLeft': case 'ShiftRight': dash(); break;
        case 'KeyR': st.reload = true; break;
        case 'KeyQ': case 'Digit1': case 'Digit2': st.swap = true; break;
        case 'KeyE': case 'KeyF': st.use = true; break;
        case 'Escape': case 'KeyP': st.pause = true; break;
      }
    }
    keys.add(e.code);
  });
  addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') st.jumpHeld = false; });
  addEventListener('blur', () => { clear(); if (st.active) st.pause = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clear(); if (st.active) st.pause = true; } });

  // ---- touch
  // stick: 5 px of rest, full speed at 33 px, and the base trails the thumb from 46 px on, so turning round is always one short move away
  const DEAD = 5, FULL = 33, R = 46, drawStick = (x, y) => { T.knob.style.transform = `translate(${x}px,${y}px)`; };
  const dropStick = () => { drawStick(0, 0); T.stick.classList.remove('on'); T.stick.style.cssText = ''; };
  const cap = (el, id) => { try { el.setPointerCapture(id); } catch {} }, fat = e => Math.max(e.width || 0, e.height || 0) > 110;
  const base = () => { const b = mv.b; T.stick.style.left = (mv.x - b.left) + 'px'; T.stick.style.top = (mv.y - b.top) + 'px'; };
  const startMove = e => { mv = { id: e.pointerId, t0: e.timeStamp, x: e.clientX, y: e.clientY, b: T.move.getBoundingClientRect(), go: false }; st.mx = st.mz = 0; drawStick(0, 0); base(); T.stick.style.bottom = T.stick.style.right = 'auto'; T.stick.classList.add('on'); };
  T.move.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return; e.preventDefault(); cap(T.move, e.pointerId); if (mv?.go || (mv && fat(e))) return; startMove(e); // a grip that never moved gives way to a real thumb
  });
  T.move.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' || !st.active) return; if (!mv) startMove(e); if (e.pointerId !== mv.id) return; // a thumb that stayed down through a menu picks up where it is
    let x = e.clientX - mv.x, y = e.clientY - mv.y, l = Math.hypot(x, y); if (l > DEAD) mv.go = true;
    if (l > R) { const k = (l - R) / l; mv.x += x * k; mv.y += y * k; x -= x * k; y -= y * k; l = R; base(); }
    drawStick(x, y); const q = Math.max(0, Math.min(1, (l - DEAD) / (FULL - DEAD)));
    // the eight main directions pull a little: nearly straight is straight
    const E = Math.PI / 4, a = Math.atan2(y, x), n = Math.round(a / E) * E, u = Math.abs(a - n) / (E / 2), t = n + Math.sign(a - n) * E / 2 * u ** 1.6;
    st.mx = Math.cos(t) * q; st.mz = Math.sin(t) * q;
  });
  const endMove = e => { if (mv && e.pointerId === mv.id) { if (!mv.go && e.type === 'pointerup' && e.timeStamp - mv.t0 < 260) st.tapAt = { x: mv.x / innerWidth, y: mv.y / innerHeight }; mv = null; st.mx = st.mz = 0; dropStick(); } };
  T.move.addEventListener('lostpointercapture', endMove);

  // look: px to radians. Speed is measured on the events' own clock, so frame rate and event rate do not matter. Slow is fine work, a quick swipe turns you right round
  const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const gain = v => ((settings.lookSmooth ? .0027 + .0035 * Math.min(1, v / .12) : .0062) + .0185 * ss(.3, 2, v)) * settings.sens;
  const turn = (x, y, v) => { const k = gain(v), flat = 1 - .62 * ss(.35, 1, v) * (1 - Math.min(1, Math.abs(y) / (Math.abs(x) * 1.2 + 1e-6))); st.lookX += x * k; st.lookY += y * k * .8 * flat; }; // thumbs swipe in arcs: a fast sideways swipe stays level
  // the view runs a few ms ahead of a fast finger to make up for the screen, and gives it back as the finger slows
  const LEAD = 9, ahead = (vx, vy, v) => { const w = LEAD * ss(.35, 1.2, v), k = gain(v) * w, x = vx * k, y = vy * k * .5; st.lookX += x - lead.x; st.lookY += y - lead.y; lead.x = x; lead.y = y; };
  // One finger steers at a time. A finger may start anywhere on the right, even on a button: if it travels it steers, if it taps it presses. Thumbs roll, so a short touch may wander.
  const HOLD = 45, ROLL = 28, ups = [];
  // Asked at the start of every frame, after the browser handed over all queued moves: a finger that rests on a button presses it now. A restless one gets longer to show that it wants to steer. How late this touch itself arrived (lag) tells how late its first move may be, so a struggling phone waits longer
  const holds = now => { for (const l of looks.values()) { if (!l.press || l.done || l.moved || looks.get(steer)?.moved) continue; const age = now - l.t0 - 2 * l.lag; if (age < HOLD || age < 120 && l.far > 4 || l.far > 11) continue; l.done = true; l.press(l); } }; // parked on a button while another finger aims: a bump, not a press
  const claim = el => el.addEventListener('touchstart', e => { if (st.active && e.cancelable) e.preventDefault(); }, { passive: false }); // a claimed touch reports its first few pixels at once; otherwise the browser holds them back in case it is a scroll
  claim(T.move); const lookOn = (el, press, release, opt = {}) => {
    claim(el);
    const add = e => { const l = { el, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, t0: e.timeStamp, vx: 0, vy: 0, v: 0, far: 0, moved: false, done: false, edge: e.clientX < 12 || e.clientX > innerWidth - 12 || e.clientY > innerHeight - 10 }; looks.set(e.pointerId, l); if (steer == null || !looks.has(steer)) steer = e.pointerId; return l; };
    el.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return; e.preventDefault(); e.stopPropagation(); setDev('touch'); if (!press && fat(e)) return; // a palm, not a finger
      cap(el, e.pointerId); const l = add(e); l.sx = st.mx; l.sz = st.mz; if (!press) return; if (opt.now?.()) { l.done = true; press(l); return; }
      l.press = press; l.lag = Math.max(0, Math.min(60, performance.now() - e.timeStamp)); // held still: no need to wait for the finger to lift, see holds()
    });
    el.addEventListener('pointermove', e => {
      let l = looks.get(e.pointerId); if (!l) { if (press || e.pointerType === 'mouse' || !st.active || fat(e)) return; l = add(e); return; }
      const list = e.getCoalescedEvents?.(), n = list?.length || 0; for (let i = 0; i < Math.max(1, n); i++) {
        const c = n ? list[i] : e, dx = c.clientX - l.x, dy = c.clientY - l.y, dt = c.timeStamp - l.t; if (!dx && !dy && i < n - 1) continue; if (!l.moved) l.far = Math.max(l.far, Math.hypot(c.clientX - l.x0, c.clientY - l.y0));
        const h = Math.max(1, dt), k = 1 - Math.exp(-h / (dt > 60 ? 1 : 22)); if (dt > 0) { l.vx += (dx / h - l.vx) * k; l.vy += (dy / h - l.vy) * k; } l.v = Math.hypot(l.vx, l.vy); l.x = c.clientX; l.y = c.clientY; l.t = c.timeStamp;
        if (!l.moved) {
          const age = c.timeStamp - l.t0, X = c.clientX - l.x0, Y = c.clientY - l.y0, d = Math.hypot(X, Y), slop = l.done ? 8 : press ? (age < 140 ? ROLL : 11) : l.edge ? 24 : settings.lookSmooth ? 4 : 2; if (d < slop) continue; l.moved = true; if (!looks.get(steer)?.moved) steer = e.pointerId; if (steer !== e.pointerId) continue;
          if (press && !l.done) { const q = Math.min(1, 40 / d); owe.x += X * q; owe.y += Y * q; } else if (!l.edge) { const q = l.v > .4 ? 1 : (d - slop) / d; turn(X * q, Y * q, l.v); } continue; // nothing of a drag is thrown away: what a button swallowed is paid back over the next frames
        }
        if (steer !== e.pointerId || Math.hypot(dx, dy) > Math.max(140, 7 * dt)) continue; // two fingers merged into one
        turn(dx, dy, l.v);
      }
      if (l.moved && steer === e.pointerId) ahead(l.vx, l.vy, l.v);
    });
    const up = e => {
      const l = looks.get(e.pointerId); if (l?.el !== el) return; looks.delete(e.pointerId); if (steer === e.pointerId) { steer = null; lead.x = lead.y = 0; for (const [id, o] of looks) if (o.moved) steer = id; }
      const age = e.timeStamp - l.t0, d = Math.max(l.far, Math.hypot(e.clientX - l.x0, e.clientY - l.y0)); if (press && !l.moved && !l.done && e.type === 'pointerup' && (age < 150 ? d < ROLL : age < 280 && d < 14)) press(l); if (!press && e.type === 'pointerup' && age < 260 && d < 12 && !l.edge) st.tapAt = { x: l.x0 / innerWidth, y: l.y0 / innerHeight }; release?.(); // a short tap on the picture: rooms asks what was under it
    };
    ups.push(up); el.addEventListener('lostpointercapture', up);
  };
  lookOn(T.look);
  lookOn(T.fire, () => { st.fire = true; st.firePressed = true; T.fire.classList.add('down'); }, () => { st.fire = false; T.fire.classList.remove('down'); }, { now: () => true });
  for (const k of ['jump', 'dash', 'reload', 'swap', 'use']) lookOn(T[k], l => { st[k] = true; if (k === 'jump') st.jumpHeld = true; if (k === 'dash') { const f = Math.hypot(l.sx, l.sz) > .3; st.dashX = f ? l.sx : st.mx; st.dashZ = f ? l.sz : st.mz; } T[k].classList.add('down'); buzz(8); setTimeout(() => T[k].classList.remove('down'), 140); }, k === 'jump' ? () => { st.jumpHeld = false; } : null, { now: () => k === 'reload' && !!st.spinning }); // stopping a reel is about timing, so that one is instant
  // a finger lifts wherever it lifts: listen on the window, so nothing can stay pressed
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType === 'mouse') return; endMove(e); for (const f of ups) f(e); }, true);
  for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { if (e.touches.length) return; if (mv) endMove({ pointerId: mv.id }); st.fire = false; T.fire.classList.remove('down'); st.jumpHeld = false; });
  T.pause.addEventListener('click', () => { if (st.active) st.pause = true; });
  addEventListener('touchmove', e => { if (st.active && e.cancelable) e.preventDefault(); }, { passive: false });

  // ---- gamepad
  const pad = { b: [] };
  const dz = v => Math.abs(v) < .16 ? 0 : (Math.abs(v) - .16) / .84 * Math.sign(v);
  let idle = null, padMove = false, kbMove = false, padFire = false;
  return {
    st, lock, holds,
    setActive(v) { st.active = v; clear(); st.dashX = null; st.jump = st.dash = st.reload = st.swap = st.use = st.pause = st.firePressed = false; st.tapAt = null; ui.setTouch(v && st.device === 'touch'); if (!v && document.pointerLockElement) document.exitPointerLock(); },
    poll(dt) {
      if (owe.x || owe.y) { const k = 1 - Math.exp(-dt * 38), x = owe.x * k, y = owe.y * k; turn(x, y, .3); owe.x -= x; owe.y -= y; if (Math.abs(owe.x) + Math.abs(owe.y) < .3) owe.x = owe.y = 0; }
      if (lead.x || lead.y) { const l = looks.get(steer); if (!l || (idle?.l === l && idle.t === l.t && (idle.n += dt) > .03)) { st.lookX -= lead.x; st.lookY -= lead.y; lead.x = lead.y = 0; } else if (idle?.l !== l || idle.t !== l.t) idle = { l, t: l.t, n: 0 }; } // the finger stopped: so does the view
      let x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), z = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      if (x || z) { const l = Math.hypot(x, z); st.mx = x / l; st.mz = z / l; kbMove = true; } else if (kbMove) { kbMove = false; st.mx = st.mz = 0; }
      const g = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected && p.mapping === 'standard');
      if (g) {
        const ax = dz(g.axes[0]), az = dz(g.axes[1]);
        if (ax || az) { st.mx = ax; st.mz = az; padMove = true; } else if (padMove) { padMove = false; st.mx = st.mz = 0; }
        const lx = dz(g.axes[2]), ly = dz(g.axes[3]); if (lx || ly || ax || az) st.pad = true; st.lookX += lx * Math.abs(lx) * 3.6 * dt * settings.sens; st.lookY += ly * Math.abs(ly) * 2.4 * dt * settings.sens;
        const p = i => g.buttons[i]?.pressed, e = i => p(i) && !pad.b[i];
        if (e(0)) st.jump = st.jumpHeld = true; if (pad.b[0] && !p(0)) st.jumpHeld = false; if (e(1) || e(4)) dash(); if (e(2)) st.reload = true; if (e(3)) st.swap = true; if (e(5)) st.use = true; if (e(9)) st.pause = true;
        if (e(7)) { st.fire = st.firePressed = true; padFire = true; } if (!p(7) && padFire) { st.fire = false; padFire = false; }
        for (let i = 0; i < 16; i++) pad.b[i] = p(i);
      }
    },
    // one-shot flags
    take(k) { const v = st[k]; st[k] = false; return v; },
  };
}
