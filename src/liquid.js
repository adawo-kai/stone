// Жидкость: капли летят по законам, лужа внизу хранит волну. Экран меряем его высотой: центр (0,0), низ y = -.5
export const DROPS = 460, COLS = 96;
const R = Math.random, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export class Liquid {
  data = new Float32Array(DROPS * 4); n = 0; wave = new Float32Array(COLS); vel = new Float32Array(COLS); live = []; auto = -1; level = -1; blob = 0; emit = 0; filled = 0;
  reset() { this.live = []; this.auto = this.level = -1; this.blob = 0; this.emit = 0; this.filled = 0; this.wave.fill(0); this.vel.fill(0); }
  // вырвалось наружу: веер капель, потом ровная струя
  burst(x, y, calm) { this.auto = -.06; this.emit = 3.4; if (calm) { this.auto = .2; this.emit = 0; this.filled = 1; return; } for (let i = 0; i < 170; i++) { const a = R() * 6.283, v = (.25 + R() * 1.25) * (R() < .3 ? 1.35 : 1); this.live.push({ x: x + Math.cos(a) * .04, y: y + Math.sin(a) * .04, u: Math.cos(a) * v * 1.15, v: Math.sin(a) * v + .35, r: .02 + R() * R() * .085, t: 0 }); } }
  poke(x, asp, k) { const c = (x / asp + .5) * (COLS - 1); for (let i = Math.max(1, Math.floor(c - 5)); i < Math.min(COLS - 1, c + 6); i++) this.vel[i] += k * Math.exp(-((i - c) ** 2) / 7); }
  step(dt, t, asp, s, open, calm, cy = 0) {
    const E = { a: sm(s / 1.25), b: sm((s - 6.62) / .95) };
    if (s > 1.4) { this.emit = 0; this.live.length = 0; }
    if (this.emit > 0 && open) { this.emit -= dt; for (let k = 0; k < dt * 105 && this.live.length < 380; k++) this.live.push({ x: (R() - .5) * .07 + .012 * Math.sin(t * 3), y: -.06 - R() * .05, u: (R() - .5) * .12, v: -.18 - R() * .3, r: .034 + R() * .05, t: 0 }); }
    if (this.auto > -1) { if (this.emit <= 0) this.filled = Math.min(1, this.filled + dt * .3); this.auto += (.2 - this.auto) * (1 - Math.exp(-dt * (this.filled > 0 ? 1.4 : .32))); }
    this.level = this.auto < -.9 ? -1 : s < 4 ? this.auto + (1.22 - this.auto) * E.a : 1.22 - 1.5 * E.b;
    const top = this.level - .5; for (let i = this.live.length - 1; i >= 0; i--) { const p = this.live[i]; p.t += dt; p.v -= 1.9 * dt; p.x += p.u * dt; p.y += p.v * dt; const under = p.y < top - .01; if (under) { this.poke(p.x, asp, clamp(p.v, -1.6, 0) * p.r * .55); this.live.splice(i, 1); } else if (p.y < -.7 || p.t > 6) this.live.splice(i, 1); }
    // волна на 96 столбиках: соседи тянут друг друга
    const w = this.wave, v = this.vel, sub = 3, h = Math.min(dt, .033) / sub; for (let k = 0; k < sub; k++) { for (let i = 0; i < COLS; i++) { const l = w[i ? i - 1 : 0], r = w[i < COLS - 1 ? i + 1 : i]; v[i] += ((l + r - 2 * w[i]) * 620 - w[i] * 5) * h; v[i] *= 1 - 1.5 * h; } for (let i = 0; i < COLS; i++) w[i] = clamp(w[i] + v[i] * h, -.12, .12); }
    let m = 0; for (let i = 0; i < COLS; i++) m += w[i] / COLS; for (let i = 0; i < COLS; i++) w[i] -= m;
    // сердце жидкости посередине камня и струя, которая в конце уходит обратно
    let n = 0; const d = this.data, put = (x, y, z, k) => { if (n < DROPS) { d.set([x, y, z, k], n * 4); n++; } };
    const want = open && s < 4 ? 1 - .5 * sm((s - .5) / .6) : s >= 4 ? sm((s - 6.5) / .5) * (1 - sm((s - 7.3) / .34)) : 0; this.blob += (want - this.blob) * (calm || s > 4 ? 1 : 1 - Math.exp(-dt * 9));
    if (this.blob > .01) { const B = this.blob; put(0, cy, .3 * B, 1.5); for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * (.5 + .13 * i), q = .055 + .035 * Math.sin(t * 1.3 + i * 2); put(Math.cos(a) * q * B * 1.25, cy + Math.sin(a) * q * B, (.13 + .05 * Math.sin(i * 7)) * B, 1); } }
    const back = sm((s - 6.75) / .2) * (1 - sm((s - 7.42) / .2)); if (back > .3) { const y0 = Math.max(this.level, -.1) - .5; for (let i = 0; i < 46; i++) { const f = (i / 46 + t * .55) % 1, y = y0 + (cy - y0) * f; put(Math.sin(f * 7 + t * 2.2) * .028 * (1 - f) + Math.sin(i * 9) * .012, y, (.075 + .03 * Math.sin(i * 5)) * back, 1); } }
    for (const p of this.live) put(p.x, p.y, p.r * 1.9 * Math.min(1, p.t * 14 + .3), 1.15); this.n = n;
  }
}
