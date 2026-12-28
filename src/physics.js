// Axis-aligned collision, ray casts and a flow-field so the crowd can find the player.
const STEP = .45;
export class Space {
  constructor(world, later) {
    this.c = world.colliders; this.b = world.bounds; this.spins = world.spins;
    this.hit = { t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, solid: false };
    this.index(); if (!later) this.initNav();
  }
  // colliders by 3 m cell, each list reaching 2 m past its cell: enough for every body and short ray that starts in it. Order is kept, so results match the full list
  index() {
    const b = this.b, S = 3, M = 2, W = this.gw = Math.ceil((b.maxX - b.minX) / S) + 2, H = this.gh = Math.ceil((b.maxZ - b.minZ) / S) + 2, L = this.lists = Array.from({ length: W * H }, () => []); this.of = this.c;
    for (const k of this.c) { const c = k.sw || k, i0 = Math.max(0, Math.floor((c.minX - M - b.minX) / S) + 1), i1 = Math.min(W - 1, Math.floor((c.maxX + M - b.minX) / S) + 1), j0 = Math.max(0, Math.floor((c.minZ - M - b.minZ) / S) + 1), j1 = Math.min(H - 1, Math.floor((c.maxZ + M - b.minZ) / S) + 1); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) L[j * W + i].push(k); }
  }
  near(x, z) { if (this.of !== this.c) return this.c; const i = Math.floor((x - this.b.minX) / 3) + 1, j = Math.floor((z - this.b.minZ) / 3) + 1; return i < 0 || j < 0 || i >= this.gw || j >= this.gh ? this.c : this.lists[j * this.gw + i]; }
  groundAt(x, z, r, feet) {
    let g = this.base || 0; // base: how high the floor is flooded
    for (const b of this.near(x, z)) {
      if (b.maxY > feet + STEP || b.maxY <= g) continue;
      const dx = x - Math.max(b.minX, Math.min(x, b.maxX)), dz = z - Math.max(b.minZ, Math.min(z, b.maxZ));
      if (dx * dx + dz * dz < r * r) g = b.maxY;
    }
    return g;
  }
  pushOut(p, r, h) {
    let touched = false;
    for (const b of this.near(p.x, p.z)) {
      if (b.maxY <= p.y + STEP || b.minY >= p.y + h) continue;
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      touched = true;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
      else { // centre is inside the box: leave by the nearest face
        const l = p.x - b.minX, q = b.maxX - p.x, n = p.z - b.minZ, s = b.maxZ - p.z, m = Math.min(l, q, n, s);
        if (m === l) p.x = b.minX - r; else if (m === q) p.x = b.maxX + r; else if (m === n) p.z = b.minZ - r; else p.z = b.maxZ + r;
      }
    }
    const { minX, maxX, minZ, maxZ } = this.b;
    if (p.x < minX + r) { p.x = minX + r; touched = true; } if (p.x > maxX - r) { p.x = maxX - r; touched = true; }
    if (p.z < minZ + r) { p.z = minZ + r; touched = true; } if (p.z > maxZ - r) { p.z = maxZ - r; touched = true; }
    return touched;
  }
  // Moves a body {pos, vel, grounded}. Returns the downward speed at landing (0 if none).
  move(o, r, h, g, dt) {
    const p = o.pos, v = o.vel, n = Math.max(1, Math.min(8, Math.ceil(Math.hypot(v.x, v.z) * dt / (r * .7)))), s = dt / n;
    let landed = 0; o.wall = false; const px = v.x, pz = v.z;
    for (let i = 0; i < n; i++) {
      p.x += v.x * s; p.z += v.z * s;
      if (this.pushOut(p, r, h)) { o.wall = true; if (o.climb && !o.grounded && v.y < 3.2 && v.y > -7) this.mantle(o, r, h, px, pz, g); }
      v.y -= g * s;
      const was = o.grounded, gy = this.groundAt(p.x, p.z, r * .7, p.y);
      let ny = p.y + v.y * s;
      if (v.y > 0) for (const b of this.near(p.x, p.z)) {
        if (b.minY < p.y + h - .05 || b.minY > ny + h) continue;
        if (p.x > b.minX - r * .5 && p.x < b.maxX + r * .5 && p.z > b.minZ - r * .5 && p.z < b.maxZ + r * .5) { ny = b.minY - h; v.y = 0; }
      }
      if (v.y <= 0 && (ny <= gy || (was && p.y - gy <= STEP))) {
        if (!was) landed = Math.max(landed, -v.y);
        ny = gy; v.y = 0; o.grounded = true;
      } else o.grounded = false;
      p.y = ny;
    }
    return landed;
  }
  // a jump that just misses a ledge gets a hand up: enough lift to clear it, never a teleport
  mantle(o, r, h, vx, vz, g) {
    const p = o.pos, l = Math.hypot(vx, vz); if (l < 1.5) return; const x = p.x + vx / l * (r + .14), z = p.z + vz / l * (r + .14); let top = 0; const L = this.near(p.x, p.z);
    for (const b of L) if (b.minY < p.y + h && b.maxY > p.y + STEP && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) top = Math.max(top, b.maxY); const up = top - p.y; if (!top || up > .95) return;
    for (const b of L) if (b.maxY > top + .05 && b.minY < top + h && x > b.minX - .1 && x < b.maxX + .1 && z > b.minZ - .1 && z < b.maxZ + .1) return; // no headroom up there
    const need = Math.sqrt(2 * Math.max(g, 9) * Math.max(.05, up - STEP + .12)); if (o.vel.y < need) { o.vel.y = need; o.climbed = .3; }
  }
  ray(ox, oy, oz, dx, dy, dz, max) {
    const h = this.hit; h.t = max; h.solid = false; h.nx = 0; h.ny = 1; h.nz = 0;
    if (dy < -1e-6) { const t = -oy / dy; if (t >= 0 && t < h.t) { h.t = t; h.solid = true; } }
    for (const b of max < 1.9 ? this.near(ox, oz) : this.c) {
      let t0 = 0, t1 = h.t, ax = -1, sg = 0;
      if (Math.abs(dx) < 1e-9) { if (ox < b.minX || ox > b.maxX) continue; }
      else { let a = (b.minX - ox) / dx, c = (b.maxX - ox) / dx, s = -1; if (a > c) { const q = a; a = c; c = q; s = 1; } if (a > t0) { t0 = a; ax = 0; sg = s; } if (c < t1) t1 = c; if (t0 > t1) continue; }
      if (Math.abs(dy) < 1e-9) { if (oy < b.minY || oy > b.maxY) continue; }
      else { let a = (b.minY - oy) / dy, c = (b.maxY - oy) / dy, s = -1; if (a > c) { const q = a; a = c; c = q; s = 1; } if (a > t0) { t0 = a; ax = 1; sg = s; } if (c < t1) t1 = c; if (t0 > t1) continue; }
      if (Math.abs(dz) < 1e-9) { if (oz < b.minZ || oz > b.maxZ) continue; }
      else { let a = (b.minZ - oz) / dz, c = (b.maxZ - oz) / dz, s = -1; if (a > c) { const q = a; a = c; c = q; s = 1; } if (a > t0) { t0 = a; ax = 2; sg = s; } if (c < t1) t1 = c; if (t0 > t1) continue; }
      if (ax < 0 || t0 >= h.t) continue;
      h.t = t0; h.solid = true; h.nx = ax === 0 ? sg : 0; h.ny = ax === 1 ? sg : 0; h.nz = ax === 2 ? sg : 0;
    }
    h.x = ox + dx * h.t; h.y = oy + dy * h.t; h.z = oz + dz * h.t;
    return h;
  }
  los(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1;
    return this.ray(ax, ay, az, dx / d, dy / d, dz / d, d - .05).solid === false;
  }
  // -------------------------------------------------------------- navigation
  initNav() { for (const _ of this.nav()) ; }
  *nav() {
    const C = this.cell = .6, b = this.b;
    const W = this.W = Math.ceil((b.maxX - b.minX) / C), H = this.H = Math.ceil((b.maxZ - b.minZ) / C);
    this.hgt = new Float32Array(W * H); this.dist = new Int32Array(W * H).fill(1e9); this.q = new Int32Array(W * H);
    for (let j = 0; j < H; j += 5) { this.heights(0, j, W, Math.min(H, j + 5)); yield; } this.last = -1; this.out = { x: 0, z: 0, d: 0 };
    if (this.spins?.length) { this.slow = new Uint8Array(W * H); this.q2 = new Int32Array(W * H); for (const s of this.spins) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (Math.hypot(b.minX + (i + .5) * C - s.x, b.minZ + (j + .5) * C - s.z) < s.r + .5) this.slow[j * W + i] = 1; } // turning floors: guests walk round them, unless you are on one
  }
  // a door went: colliders changed inside this box
  opened(g) { this.index(); const C = this.cell, b = this.b; this.heights(Math.max(0, Math.floor((g.minX - 1 - b.minX) / C)), Math.max(0, Math.floor((g.minZ - 1 - b.minZ) / C)), Math.min(this.W, Math.ceil((g.maxX + 1 - b.minX) / C)), Math.min(this.H, Math.ceil((g.maxZ + 1 - b.minZ) / C))); this.last = -1; }
  heights(i0, j0, i1, j1) {
    const C = this.cell, b = this.b, W = this.W;
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const x = b.minX + (i + .5) * C, z = b.minZ + (j + .5) * C, r = .42; let top = 0;
      for (const k of this.near(x, z)) {
        if (k.mv || k.minY > 1.9 && k.minY > top + 1.9) continue;
        const dx = x - Math.max(k.minX, Math.min(x, k.maxX)), dz = z - Math.max(k.minZ, Math.min(z, k.maxZ));
        if (dx * dx + dz * dz < r * r && k.maxY > top) top = k.maxY;
      }
      this.hgt[j * W + i] = top;
    }
  }
  idx(x, z) {
    const i = Math.max(0, Math.min(this.W - 1, Math.floor((x - this.b.minX) / this.cell))), j = Math.max(0, Math.min(this.H - 1, Math.floor((z - this.b.minZ) / this.cell)));
    return j * this.W + i;
  }
  flood(x, z, y) {
    const me = this.idx(x, z);
    if (me === this.last) return; this.last = me;
    const { W, H, dist, q, hgt } = this; dist.fill(1e9);
    let a = 0, e = 0; const ci = me % W, cj = (me / W) | 0;
    // seed around the player so standing on a table does not break pathing
    for (let rad = 0; rad < 5 && e < 3; rad++) for (let j = cj - rad; j <= cj + rad; j++) for (let i = ci - rad; i <= ci + rad; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue; const k = j * W + i;
      if (dist[k] === 1e9 && (hgt[k] <= y + .5) && (hgt[k] < .5 || Math.abs(hgt[k] - y) < .6)) { dist[k] = rad * 10; q[e++] = k; }
    }
    const S = this.slow && !this.slow[me]; this.e2 = S ? 0 : -1; for (let pass = 0; pass < 2; pass++) { while (a < e) {
      const k = q[a++], i = k % W, j = (k / W) | 0, d = dist[k] + 10;
      if (i > 0) e = this.relax(k, k - 1, d, e); if (i < W - 1) e = this.relax(k, k + 1, d, e);
      if (j > 0) e = this.relax(k, k - W, d, e); if (j < H - 1) e = this.relax(k, k + W, d, e);
    } if (!(this.e2 > 0)) break; const n2 = this.e2; this.e2 = -1; for (let i = 0; i < n2; i += 2) { const n = this.q2[i]; if (dist[n] === 1e9) { dist[n] = this.q2[i + 1]; q[e++] = n; } } }
  }
  relax(k, n, d, e) {
    if (this.dist[n] !== 1e9) return e;
    // k is nearer the player; an agent goes n -> k. It may drop any height but climb only one step.
    if (this.hgt[k] - this.hgt[n] > .5 || this.hgt[n] > 3) return e;
    if (this.e2 >= 0 && this.slow[n]) { if (this.e2 < this.q2.length - 1) { this.q2[this.e2++] = n; this.q2[this.e2++] = d; } return e; }
    this.dist[n] = d; this.q[e] = n; return e + 1;
  }
  // y, used in levels: feet height, so nobody leans for ever on a table that is only a way down
  dir(x, z, y = 1e9) {
    const { W, H, dist, hgt } = this, k = this.idx(x, z), i = k % W, j = (k / W) | 0, o = this.out;
    const top = y + .5, off = hgt[k] > top; let best = off ? 1e8 : dist[k], bi = 0, bj = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= W || b >= H) continue;
      if (di && dj && (dist[j * W + a] === 1e9 || dist[b * W + i] === 1e9)) continue;
      if (hgt[b * W + a] > top || (di && dj && !off && (hgt[j * W + a] > top || hgt[b * W + i] > top))) continue;
      const d = dist[b * W + a] + (di && dj ? 1 : 0); if (d < best) { best = d; bi = di; bj = dj; }
    }
    o.d = dist[k]; 
    if (!bi && !bj) { o.x = o.z = 0; return o; }
    const tx = this.b.minX + (i + bi + .5) * this.cell - x, tz = this.b.minZ + (j + bj + .5) * this.cell - z, l = Math.hypot(tx, tz) || 1;
    o.x = tx / l; o.z = tz / l; return o;
  }
}
