// Mouse + keyboard, touch and gamepad, reduced to one small state object.
export function createInput(canvas, ui, settings) {
  const st = { mx: 0, mz: 0, lookX: 0, lookY: 0, fire: false, firePressed: false, jump: false, dash: false, reload: false, swap: false, use: false, pause: false, device: matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse', active: false, locked: false };
  const keys = new Set(), T = ui.touch;
  const setDev = d => { if (st.device !== d) { st.device = d; ui.setDevice(d); ui.setTouch(d === 'touch' && st.active); } };
  const clear = () => { keys.clear(); st.fire = false; st.mx = st.mz = 0; st.lookX = st.lookY = 0; mv = null; looks.clear(); held.clear(); drawStick(0, 0); };
  let mv = null, noLock = false; const looks = new Map(), held = new Set();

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
    st.lookX += e.movementX * .0022 * settings.sens; st.lookY += e.movementY * .0022 * settings.sens;
  });
  let dragLook = false;
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') { setDev('touch'); return; }
    setDev('mouse');
    if (!st.active) return;
    if (!st.locked) { lock(); if (e.button === 2) dragLook = true; if (!noLock) { setTimeout(() => { if (!st.locked && st.active) noLock = true; }, 700); return; } }
    if (e.button === 0) { st.fire = true; st.firePressed = true; }
    if (e.button === 2) st.dash = true;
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
        case 'Space': st.jump = true; break;
        case 'ShiftLeft': case 'ShiftRight': st.dash = true; break;
        case 'KeyR': st.reload = true; break;
        case 'KeyQ': case 'Digit1': case 'Digit2': st.swap = true; break;
        case 'KeyE': case 'KeyF': st.use = true; break;
        case 'Escape': case 'KeyP': st.pause = true; break;
      }
    }
    keys.add(e.code);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { clear(); if (st.active) st.pause = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clear(); if (st.active) st.pause = true; } });

  // ---- touch
  const R = 52;
  const drawStick = (x, y) => { T.knob.style.transform = `translate(${x}px,${y}px)`; };
  const cap = (el, id) => { try { el.setPointerCapture(id); } catch {} };
  T.move.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || mv) return; e.preventDefault(); cap(T.move, e.pointerId);
    const b = T.move.getBoundingClientRect();
    mv = { id: e.pointerId, x: e.clientX, y: e.clientY };
    T.stick.style.left = (e.clientX - b.left) + 'px'; T.stick.style.top = (e.clientY - b.top) + 'px'; T.stick.style.bottom = 'auto'; T.stick.style.right = 'auto';
    T.stick.classList.add('on');
  });
  T.move.addEventListener('pointermove', e => {
    if (!mv || e.pointerId !== mv.id) return;
    let x = e.clientX - mv.x, y = e.clientY - mv.y; const l = Math.hypot(x, y);
    if (l > R) { // the base trails the thumb so direction changes stay instant
      const k = (l - R) / l; mv.x += x * k; mv.y += y * k; x -= x * k; y -= y * k;
      const b = T.move.getBoundingClientRect(); T.stick.style.left = (mv.x - b.left) + 'px'; T.stick.style.top = (mv.y - b.top) + 'px';
    }
    drawStick(x, y);
    const m = Math.min(1, Math.hypot(x, y) / R), q = m < .14 ? 0 : Math.min(1, (m - .14) / .6), n = Math.hypot(x, y) || 1;
    st.mx = x / n * q; st.mz = y / n * q;
  });
  const endMove = e => { if (mv && e.pointerId === mv.id) { mv = null; st.mx = st.mz = 0; drawStick(0, 0); T.stick.classList.remove('on'); T.stick.style.cssText = ''; } };
  T.move.addEventListener('pointerup', endMove); T.move.addEventListener('pointercancel', endMove); T.move.addEventListener('lostpointercapture', endMove);

  const lookOn = (el, onDown, onUp) => {
    el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; e.preventDefault(); e.stopPropagation(); setDev('touch'); cap(el, e.pointerId); looks.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() }); onDown?.(); });
    el.addEventListener('pointermove', e => {
      const l = looks.get(e.pointerId); if (!l) return;
      const dx = e.clientX - l.x, dy = e.clientY - l.y, now = performance.now(), sp = Math.hypot(dx, dy) / Math.max(4, now - l.t);
      l.x = e.clientX; l.y = e.clientY; l.t = now;
      const k = .0058 * settings.sens * (1 + Math.min(1.1, sp * .55)); // gentle acceleration: small drags aim, flicks turn around
      st.lookX += dx * k; st.lookY += dy * k * .8;
    });
    const up = e => { if (looks.delete(e.pointerId)) onUp?.(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  };
  lookOn(T.look);
  lookOn(T.fire, () => { st.fire = true; st.firePressed = true; T.fire.classList.add('down'); }, () => { st.fire = false; T.fire.classList.remove('down'); });
  for (const k of ['jump', 'dash', 'reload', 'swap', 'use']) lookOn(T[k], () => { st[k] = true; T[k].classList.add('down'); try { navigator.vibrate?.(8); } catch {} }, () => T[k].classList.remove('down'));
  T.pause.addEventListener('click', () => { if (st.active) st.pause = true; });
  addEventListener('touchmove', e => { if (st.active && e.cancelable) e.preventDefault(); }, { passive: false });

  // ---- gamepad
  const pad = { b: [] };
  const dz = v => Math.abs(v) < .16 ? 0 : (Math.abs(v) - .16) / .84 * Math.sign(v);
  let padMove = false, kbMove = false, padFire = false;
  return {
    st, lock,
    setActive(v) { st.active = v; clear(); st.jump = st.dash = st.reload = st.swap = st.use = st.pause = st.firePressed = false; ui.setTouch(v && st.device === 'touch'); if (!v && document.pointerLockElement) document.exitPointerLock(); },
    poll(dt) {
      let x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), z = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      if (x || z) { const l = Math.hypot(x, z); st.mx = x / l; st.mz = z / l; kbMove = true; } else if (kbMove) { kbMove = false; st.mx = st.mz = 0; }
      const g = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected && p.mapping === 'standard');
      if (g) {
        const ax = dz(g.axes[0]), az = dz(g.axes[1]);
        if (ax || az) { st.mx = ax; st.mz = az; padMove = true; } else if (padMove) { padMove = false; st.mx = st.mz = 0; }
        const lx = dz(g.axes[2]), ly = dz(g.axes[3]); st.lookX += lx * Math.abs(lx) * 3.6 * dt * settings.sens; st.lookY += ly * Math.abs(ly) * 2.4 * dt * settings.sens;
        const p = i => g.buttons[i]?.pressed, e = i => p(i) && !pad.b[i];
        if (e(0)) st.jump = true; if (e(1) || e(4)) st.dash = true; if (e(2)) st.reload = true; if (e(3)) st.swap = true; if (e(5)) st.use = true; if (e(9)) st.pause = true;
        if (e(7)) { st.fire = st.firePressed = true; padFire = true; } if (!p(7) && padFire) { st.fire = false; padFire = false; }
        for (let i = 0; i < 16; i++) pad.b[i] = p(i);
      }
    },
    // one-shot flags
    take(k) { const v = st[k]; st[k] = false; return v; },
  };
}
