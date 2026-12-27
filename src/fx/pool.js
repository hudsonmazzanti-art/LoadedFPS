// A pool is one draw call: an instanced quad/box/chip whose instances are plain records in a single
// interleaved buffer. Records are written once at spawn; all motion happens in the vertex shader from
// (uTime - birth), so an idle or busy pool costs nothing on the CPU after the write.
import * as THREE from 'three';

export class Pool {
  // layout: [['iA',4], ...] ; birth is always float 3 of a record and life float 7
  constructor({ name, geometry, material, layout, capacity, reserved = 0, renderOrder = 0 }) {
    let stride = 0;
    for (const l of layout) stride += l[1];
    this.stride = stride;
    this.cap = capacity;
    this.reserved = reserved;            // first N slots are kept for priority records (telegraphs)
    this.data = new Float32Array(stride * capacity);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = geometry.index;
    for (const k in geometry.attributes) geo.setAttribute(k, geometry.attributes[k]);
    const buf = this.buf = new THREE.InstancedInterleavedBuffer(this.data, stride, 1);
    buf.setUsage(THREE.DynamicDrawUsage);
    let off = 0;
    for (const [n, size] of layout) { geo.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, size, off)); off += size; }
    geo.instanceCount = 0;
    this.geo = geo;
    const mesh = this.mesh = new THREE.Mesh(geo, material);
    mesh.name = 'fx-' + name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = renderOrder;
    mesh.raycast = () => {};
    mesh.visible = false;
    this._r0 = { start: 0, count: 0 };
    this._r1 = { start: 0, count: 0 };
    this.clear();
  }

  clear() {
    this.head = this.reserved;
    this.rhead = 0;
    this.count = 0;                      // high-water mark: only slots below this are drawn
    this.maxEnd = -1;
    this.geo.instanceCount = 0;
    this.mesh.visible = false;
    if (this.reserved) this.data.fill(0, 0, this.reserved * this.stride);
  }

  // Take the next slot (oldest is overwritten when full) and return its float offset.
  alloc(end, priority = false) {
    let slot;
    if (priority && this.reserved) {
      slot = this.rhead; this.rhead = (slot + 1) % this.reserved;
    } else {
      slot = this.head; this.head = slot + 1 >= this.cap ? this.reserved : slot + 1;
    }
    if (this.reserved && this.count === 0) this.mark(0, this.reserved);
    if (slot >= this.count) { this.count = slot + 1; this.geo.instanceCount = this.count; }
    if (this.count < this.reserved) { this.count = this.reserved; this.geo.instanceCount = this.count; }
    if (end > this.maxEnd) this.maxEnd = end;
    this.mesh.visible = true;
    this.mark(slot, 1);
    return slot * this.stride;
  }

  // Extend the pending upload range. After a ring wrap a second range is opened so the untouched middle is skipped.
  mark(slot, n) {
    const s = this.stride, a = slot * s, b = a + n * s, ur = this.buf.updateRanges;
    if (ur.length === 0) {
      this._r0.start = a; this._r0.count = b - a; ur.push(this._r0);
    } else if (ur.length === 1 && a >= this._r0.start) {
      if (b > this._r0.start + this._r0.count) this._r0.count = b - this._r0.start;
    } else if (ur.length === 1) {
      this._r1.start = a; this._r1.count = b - a; ur.push(this._r1);
    } else {
      const r = a >= this._r0.start ? this._r0 : this._r1;
      const end = Math.max(r.start + r.count, b);
      if (a < r.start) r.start = a;
      r.count = end - r.start;
    }
    this.buf.needsUpdate = true;
  }

  // Everything has expired: rewind so the vertex stage has nothing to chew on.
  update(now) { if (this.count && now > this.maxEnd) this.clear(); }

  dispose() { this.geo.dispose(); }
}
