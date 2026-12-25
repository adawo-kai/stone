// Поведение: удары, раскол, прокрутка, конец и новый камень
import * as THREE from 'three';
import { Scene } from './scene.js';
import { Liquid, COLS } from './liquid.js';
import { sound } from './sound.js';
import { words } from './words.js';
const $ = (id) => document.getElementById(id), root = document.documentElement, T = words[root.lang] || words.ru, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k, damp = (r, dt) => 1 - Math.exp(-r * dt), V3 = THREE.Vector3, Q = THREE.Quaternion;
const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 700, calmQ = matchMedia('(prefers-reduced-motion: reduce)'); let calm = calmQ.matches; calmQ.addEventListener('change', () => { calm = calmQ.matches; });
const CENTER = [2.1, 3.35, 4.6, 5.85], END = 8.5, canvas = $('c'), stage = $('stage'), hint = $('hint'), secs = [...document.querySelectorAll('section')];
history.scrollRestoration = 'manual'; scrollTo(0, 0);

let sc; try { sc = new Scene(canvas, phone); } catch (e) { console.warn(e); }
const liquid = new Liquid(), st = { hits: 0, broken: false, tb: 0, s: 0, seed: 0, sent: false, flash: 0, drop: 1, landed: true, grow: [0, 0, 0], pause: 0, mended: false, word: -1 };
const base = new Q(), user = new Q(), tq = new Q(), tq2 = new Q(), kick = { p: new V3(), v: new V3(), r: new V3(), w: new V3() }, mouse = { x: 0, y: 0, ux: 9, uy: 9, sx: 0, sy: 0 }, spin = { x: 0, y: 0 }, tv = new V3(), hitAt = [];
const dust = []; let W = 0, H = 0, foot = 122, quality = 0, slow = 0, last = 0, T0 = 0;

// ---- надпись во весь лист: ширина по буквам, высота растянута
const capOf = (() => { const x = document.createElement('canvas').getContext('2d'); return () => { x.font = '900 200px "Sofia Sans Extra Condensed Variable"'; const m = x.measureText('Н'); return { cap: m.actualBoundingBoxAscent / 200, asc: m.fontBoundingBoxAscent / 200, desc: m.fontBoundingBoxDescent / 200, w: (s) => x.measureText(s).width / 200 }; }; })();
const fitTitle = (el, bottom) => { const m = parseFloat(getComputedStyle(root).getPropertyValue('--m')) || Math.max(16, Math.min(32, W * .022)), f = capOf(), top = 66, gap = Math.max(12, H * .022), spans = [...el.children], h = (H - top - bottom - gap * (spans.length - 1)) / spans.length; spans.forEach((sp, i) => { const w = f.w(sp.textContent), size = (W - 2 * m) / w, real = Math.min(size, h / f.cap / .8), sx = size / real; const sy = h / (real * f.cap); const y = top + i * (h + gap) + (h - Math.min(sy, 4) * real * f.cap); const k = Math.min(sy, 4); sp.style.fontSize = `${real}px`; sp.style.transform = `translate(${m}px, ${y - (((1 - f.asc - f.desc) / 2 + f.asc - f.cap) * real) * k}px) scale(${sx}, ${k})`; }); };
const LEVELS = phone ? [[1.6, .42], [1.3, .36], [1, .32]] : [[1.75, .5], [1.35, .42], [1, .36]];
const resize = (force) => { const w = stage.clientWidth, h = stage.clientHeight; if (!force && w === W && h === H) return; const re = !W || Math.abs(w / h - W / H) > .02; W = w; H = h; $('t2').hidden = false; $('t1').hidden = false; fitTitle($('t1'), 74); foot = $('end').offsetHeight + parseFloat(getComputedStyle($('end')).bottom) + (H < 500 ? 12 : 26); fitTitle($('t2'), foot); titles(); if (!sc) return; const [d, q] = LEVELS[quality]; sc.size(W, H, Math.min(devicePixelRatio || 1, d), q); if (re || force === 'words') sc.setWords(T.phrases); };
const titles = () => { const end = st.s > 4; $('t1').hidden = end; $('t2').hidden = !end; };

// ---- удар
const hashSeed = (a) => { let h = 2166136261; for (const v of a) { h ^= v & 0xffff; h = Math.imul(h, 16777619); h ^= h >>> 13; } return h >>> 0; };
const setSeed = (n) => { st.seed = n; sc.palette(n); };
const place = () => ({ no: String(st.seed % 1e6).padStart(6, '0').replace(/(\d{3})/, '$1 ') });
const say = (t, light) => { hint.classList.toggle('off', !t); if (t) hint.textContent = t; hint.classList.toggle('light', !!light); };
const chips = (x, y, n, v) => { for (let i = 0; i < n && dust.length < 210; i++) { const a = Math.random() * 6.283, s = v * (.2 + Math.random()); dust.push({ x, y, u: Math.cos(a) * s, v: Math.sin(a) * s + .15, r: 1.5 + Math.random() ** 3 * 9, t: 0, l: .5 + Math.random() * .9 }); } };
const toScreen = (p) => { tv.copy(p).project(sc.cam); return [tv.x * .5 * sc.asp, tv.y * .5]; };
const strike = (hit) => {
  if (st.broken || st.pause > 0 || st.drop < 1 || !sc) return false;
  if (!hit) { const k = [[-.22, .16], [.26, .06], [.02, -.12]][st.hits], asp = sc.asp, u = 2 / sc.vh; hit = sc.pick(k[0] * 2 * u / asp * 1.2, k[1] * 2 * u * 1.6) || sc.pick(0, 0); if (!hit) return false; }
  const q = bodyQ(tq2).clone().invert(), local = hit.point.clone().sub(kick.p).applyQuaternion(q), i = st.hits; sc.M.rock.uniforms.uHit.value[i].set(local.x, local.y, local.z, .001); hitAt.push(Math.round(local.x * 400), Math.round(local.y * 400), Math.round(local.z * 400), Math.round(performance.now()) & 1023);
  if (!st.sent) setSeed(hashSeed(hitAt)); st.hits++; st.flash = 1; st.pause = i === 2 ? .42 : .3; const d = hit.point.clone().normalize(); kick.v.addScaledVector(d, -2.4); kick.w.add(new V3(-hit.point.y, hit.point.x, 0).multiplyScalar(2.6)); const [x, y] = toScreen(hit.point); chips(x, y, 26 + i * 14, .5 + .12 * i); sound.hit(i); navigator.vibrate?.(i === 2 ? [30, 40, 60] : 18 + i * 10); if (st.hits < 3) say(T.hits[st.hits]); else { say(''); st.fuse = calm ? .06 : .38; } return true;
};
const crack = () => { if (st.broken) return; st.broken = true; st.tb = 0; st.flash = 1.4; kick.v.set(0, 0, 0); kick.p.set(0, 0, 0); chips(0, 0, 120, 1.3); liquid.burst(0, 0, calm); sound.crack(); navigator.vibrate?.([80, 30, 120]); root.classList.remove('lock'); $('hit').hidden = true; $('no').textContent = `${T.no}${place().no}.`; };
const renew = (first) => { scrollTo(0, 0); root.classList.add('lock'); Object.assign(st, { hits: 0, broken: false, tb: 0, s: 0, flash: 0, drop: first && calm ? 1 : 0, landed: false, grow: [0, 0, 0], pause: 0, mended: false, word: -1, fuse: 0 }); hitAt.length = 0; $('no').textContent = `${T.no}000 000.`; if (!first) { st.sent = false; history.replaceState(null, '', location.pathname); } liquid.reset(); base.setFromEuler(new THREE.Euler(Math.random() * .7 - .35, first ? .4 : Math.random() * 6.28, Math.random() * .5 - .25)); user.identity(); spin.x = spin.y = 0; for (const h of sc.M.rock.uniforms.uHit.value) h.set(0, 0, 0, 0); $('hit').hidden = false; $('end').classList.remove('on'); $('end').inert = true; titles(); say(st.sent ? T.got : T.hits[0]); };

// ---- поза камня
const bodyQ = (o) => { const sw = calm ? 0 : .06 * Math.sin(T0 * .45); tq.setFromEuler(new THREE.Euler(kick.r.x + mouse.sy * -.12, kick.r.y + mouse.sx * .2 + sw, kick.r.z)); return o.copy(tq).multiply(user).multiply(base); };
const ax = Array.from({ length: 15 }, (_, i) => new V3(Math.sin(i * 12.9), Math.sin(i * 78.2 + 1), Math.sin(i * 37.7 + 2)).normalize()), cq = new Q(), cp = new V3();
let lift = 0, size = 1; const pose = (E, drop) => { sc.bit.value = E > .015 ? 1 : 0; const q = bodyQ(tq2), wide = Math.max(1, sc.asp * .82), e1 = drop < 1 ? (1 - drop) ** 2 : 0; for (const c of sc.chunks) { const i = c.i; cp.copy(c.c).applyQuaternion(q).multiplyScalar(size); c.m.scale.setScalar(size); const l = Math.hypot(cp.x, cp.y), a = i * 2.4, k = clamp(l / .45), dx = lerp(Math.cos(a), cp.x / (l || 1), k), dy = lerp(Math.sin(a), cp.y / (l || 1), k), n = Math.hypot(dx, dy) || 1, far = E * (.92 + .4 * Math.abs(Math.sin(i * 5.3))); c.m.position.set(cp.x + dx / n * far * wide, cp.y + dy / n * far + e1 * 1.2 + lift * sc.vh, cp.z + Math.max(0, E - .8) * (Math.sin(i * 3.7) * .9 + .3) + e1 * 5).add(kick.p); if (E > .02 && !calm) { c.m.position.y += Math.sin(T0 * .8 + i * 2) * .035 * Math.min(1, E * 2); c.m.position.x += Math.cos(T0 * .6 + i * 3) * .025 * Math.min(1, E * 2); } cq.setFromAxisAngle(ax[i], E * (.9 + .5 * Math.sin(i * 9)) + (E > .02 ? .05 * Math.sin(T0 * .5 + i) * Math.min(1, E) : 0)); c.m.quaternion.copy(cq).multiply(q); c.m.updateMatrixWorld(); } };

// ---- кадр
const tick = (dt) => {
  T0 += dt; const u = sc.u, target = st.broken ? clamp(scrollY / H, 0, END) : 0; st.s = Math.abs(target - st.s) < .0004 ? target : lerp(st.s, target, calm ? 1 : damp(7.5, dt)); const s = st.s;
  mouse.sx = lerp(mouse.sx, mouse.x, damp(4, dt)); mouse.sy = lerp(mouse.sy, mouse.y, damp(4, dt)); st.pause = Math.max(0, st.pause - dt); st.flash *= Math.exp(-dt * 4.2); if (st.fuse > 0 && (st.fuse -= dt) <= 0) crack(); if (st.broken) { const was = st.tb, at = calm ? .3 : 2.6; st.tb += dt; if (was < at && st.tb >= at && st.s < .1) say(T.down, true); }
  // отдача: пружина
  for (const [p, v, k, c] of [[kick.p, kick.v, 260, 17], [kick.r, kick.w, 200, 15]]) { v.addScaledVector(p, -k * dt).multiplyScalar(Math.exp(-c * dt)); p.addScaledVector(v, dt); }
  if (!drag && (Math.abs(spin.x) + Math.abs(spin.y) > .001)) { turn(spin.x * dt, spin.y * dt); const f = Math.exp(-dt * 3); spin.x *= f; spin.y *= f; }
  if (st.drop < 1) { st.drop = Math.min(1, st.drop + dt / .62); if (st.drop === 1 && !st.landed) { st.landed = true; kick.v.z = -1.6; kick.w.set(1, -.7, .4); chips(0, -.12, 26, .35); sound.land(); } }
  for (let i = 0; i < 3; i++) { const h = u && sc.M.rock.uniforms.uHit.value[i]; if (st.hits > i) { st.grow[i] = lerp(st.grow[i], [1.15, 1.75, 3.4][i], damp(calm ? 60 : 9, dt)); h.w = st.grow[i]; } }
  // раскол, разлёт, сборка
  const open = st.broken, pop = open ? (calm ? 1 : 1 + -Math.exp(-st.tb * 5.5) * Math.cos(st.tb * 6.5)) : 0; let E; if (s < 4) E = pop * .5 + (open ? .035 * Math.min(st.tb, 5) : 0) + 3.4 * sm((s - .05) / 1.15); else { const k = clamp((s - 6.55) / 1.3); E = 3.9 * (1 - k) ** 2.2; if (k >= 1) E = 0; }
  const seam = s > 4 ? sm((s - 7.62) / .28) : 0; if (s > 7.86 && !st.mended) { st.mended = true; st.flash = .5; sound.mend(); kick.v.z = -.7; } if (s < 7.4) st.mended = false;
  const R = sc.M.rock.uniforms; R.uOpen.value = open ? 1 : 0; R.uSeam.value = seam; R.uFlash.value = seam > .5 ? st.flash * .4 : st.flash; R.uDim.value = 1;
  { const k = sm((s - 6.6) / .7); lift = k * (.5 - (66 + (H - foot)) / 2 / H); size = 1 - k * (W <= 760 ? .14 : .05); } pose(E, st.drop); const rock = E < 3.6; liquid.step(dt, T0, sc.asp, s, open, calm, lift); const full = liquid.level > 1.14;
  // космос: полёт, событие, слова
  u.uT.value = T0; u.uZ.value = s * .62 + (calm ? 0 : T0 * .03); u.uLook.value.set(mouse.sx * .1, mouse.sy * .07); const ev = sc.M.neb.uniforms.uEv.value, near = (c, a, b) => clamp((s - c + a) / (a + b)); ev.set(sm((s - CENTER[0] + .75) / .5) * (1 - sm((s - CENTER[0] - .25) / .45)), 0, 0, 0); const n1 = near(CENTER[1], .6, .62), n2 = near(CENTER[2], .9, .5); ev.y = n1 < 1 ? n1 : 0; ev.z = n2 < 1 ? n2 : 0;
  sc.M.neb.uniforms.uGlow.value = 1 - .45 * sm((s - 1.4) / .5) * (1 - sm((s - 6.1) / .5)); let any = false; sc.words.forEach((w, k) => { const x = s - CENTER[k], i = clamp((x + .58) / .46), o = clamp((x - .3) / .3), vis = i > 0 && o < 1; w.p.visible = w.v.visible = vis; any ||= vis; w.un.uIn.value = i; w.un.uOut.value = o; w.un.uCalm.value = calm ? 1 : 0; w.un.uH.value = Math.max(.8, Math.min(1.5, H / 900)) * (phone ? .9 : 1); w.un.uMouse.value.set(mouse.ux, mouse.uy); w.un.uTint.value.set(...[[1, .3, .13], [.38, .74, 1], [1, .56, .1], [1, .72, .5]][k]); w.v.material.uniforms.uK.value = sm(i * 1.4 - .3) * (1 - sm(o * 1.6)); const a = sm((x + .3) / .16) * (1 - sm((x - .26) / .14)); secs[k].style.opacity = a.toFixed(3); if (i > .6 && o < .3 && st.word !== k) { st.word = k; sound.word(k); } });
  for (let i = dust.length - 1; i >= 0; i--) { const p = dust[i]; p.t += dt; p.v -= 1.5 * dt; p.x += p.u * dt; p.y += p.v * dt; if (p.t > p.l) dust.splice(i, 1); } const da = sc.dust.a; dust.forEach((p, i) => da.set([p.x, p.y, p.r, clamp((1 - p.t / p.l) * 3)], i * 4)); sc.dust.n = dust.length;
  sc.render({ level: liquid.level, wave: liquid.wave, full, rock: rock && (!full || s < 1.6 || s > 6.4), lift: clamp(E * .6 + (1 - st.drop)), cosmos: st.hits > 0, drops: liquid, words: any });
  // надписи поверх
  root.classList.toggle('lit', liquid.level > .97); if (st.broken && s > .12 && !hint.classList.contains('off')) say(''); if ($('t1').hidden !== s > 4) titles(); const fin = s > 7.8; if ($('end').classList.contains('on') !== fin) { $('end').classList.toggle('on', fin); $('end').inert = !fin; } sound.space(open ? .25 + .75 * clamp(liquid.level) * (1 - sm((s - 7) / .8)) : 0, st.seed);
};
const loop = (now) => { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (raw <= 0) return; const dt = Math.min(raw, .05); tick(dt); if (raw < .2 && T0 > 1.2) { slow = slow ? slow * .97 + raw * .03 : raw; if (slow > .0215 && quality < 2 && !(st.hits === 3 && st.tb < 1.2)) { quality++; slow = .012; resize(true); } } };

// ---- руки
let drag = null; const turn = (x, y) => { tq.setFromEuler(new THREE.Euler(y, x, 0)); user.premultiply(tq); };
const ptr = (e) => { mouse.x = e.clientX / W * 2 - 1; mouse.y = -(e.clientY / H * 2 - 1); mouse.ux = mouse.x * .5 * sc.asp; mouse.uy = mouse.y * .5; };
const bind = () => {
  canvas.addEventListener('pointerdown', (e) => { ptr(e); if (st.s > .4 && st.s < 7.8) return; drag = { x: e.clientX, y: e.clientY, d: 0, t: e.timeStamp, id: e.pointerId, h: st.broken && st.s < 1 ? null : sc.pick(mouse.x, mouse.y) }; if (drag.h && (!st.broken || e.pointerType === 'mouse')) { canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); } });
  addEventListener('pointermove', (e) => { const ox = mouse.ux; ptr(e); if (drag && drag.id === e.pointerId) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.d += Math.hypot(dx, dy); if (drag.h && drag.d > 7) { const k = 3.4 / Math.min(W, H); turn(dx * k, dy * k); const s = Math.max(8, e.timeStamp - drag.t) / 1000; spin.x = lerp(spin.x, dx * k / s, .4); spin.y = lerp(spin.y, dy * k / s, .4); } drag.t = e.timeStamp; } else if (e.pointerType === 'mouse') canvas.classList.toggle('aim', !st.broken && Math.hypot(mouse.ux, mouse.uy) < 1.3 / sc.vh); if (liquid.level > 0 && liquid.level < 1 && Math.abs(mouse.uy + .5 - liquid.level) < .09) liquid.poke(mouse.ux, sc.asp, clamp((mouse.ux - ox) * 6, -.35, .35)); });
  const up = (e) => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; canvas.classList.remove('drag'); if (d.d <= 7 && !st.broken && e.type === 'pointerup') { spin.x = spin.y = 0; if (d.h) strike(sc.pick(mouse.x, mouse.y)); } else if (e.timeStamp - d.t > 90) spin.x = spin.y = 0; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); document.addEventListener('pointerleave', () => { mouse.ux = mouse.uy = 9; mouse.x = mouse.y = 0; });
  let wl = 0; addEventListener('wheel', (e) => { if (st.broken || e.ctrlKey) return; const n = performance.now(); if (e.deltaY > 8 && n - wl > 700) { if (strike()) wl = n; } }, { passive: true });
  $('hit').addEventListener('click', () => strike()); addEventListener('keydown', (e) => { if (st.broken || e.repeat) return; if (['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.target.closest?.('button, a')) { e.preventDefault(); strike(); } });
  $('sound').addEventListener('click', () => { sound.toggle(); label(); }); addEventListener('resize', () => resize()); document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));
  $('again').addEventListener('click', () => { renew(); $('hit').focus({ preventScroll: true }); }); $('send').addEventListener('click', send); $('save').addEventListener('click', save);
};
const label = () => { $('sound').textContent = sound.on ? T.soundOff : T.soundOn; };
const link = () => `${location.origin}${location.pathname}#k=${st.seed.toString(36)}`;
const flashText = (b, t) => { const o = b.dataset.t ||= b.textContent; b.textContent = t; clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = o; }, 2200); };
const send = async () => { const url = link(); if (phone && navigator.share) { try { await navigator.share({ title: document.title, text: T.shareText, url }); } catch { /* человек передумал */ } return; } try { await navigator.clipboard.writeText(url); flashText($('send'), T.copied); } catch { prompt(T.send, url); } };
// открытка 1080×1350: тот же космос, снятый в другом размере
const postcard = () => { const w = 1080, h = 1350, keep = sc.words, k = { W, H }; sc.size(w, h, 1, .6); sc.setWords([{ lines: T.phrases[3].lines, tall: T.phrases[3].tall }]); const x = sc.words[0]; x.p.visible = x.v.visible = true; x.un.uIn.value = 1; x.un.uOut.value = 0; x.un.uH.value = 1.5; x.v.material.uniforms.uK.value = 1; sc.M.neb.uniforms.uEv.value.set(0, 0, 0, 0); sc.u.uZ.value = 3.4; sc.render({ level: 2, wave: liquid.wave, full: true, rock: false, lift: 0, cosmos: true, drops: liquid, words: true }); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(canvas, 0, 0); g.fillStyle = '#fbf6ee'; g.textAlign = 'center'; g.font = '800 38px "Sofia Sans Variable"'; g.fillText(T.name, w / 2, 92); g.font = '600 32px "Sofia Sans Variable"'; g.fillText(`${T.no}${place().no}`, w / 2, h - 78); void keep; W = H = 0; void k; resize(true); return c; };
const save = () => postcard().toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `kok-tash-${st.seed.toString(36)}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/png');

const boot = async () => {
  await Promise.all(['900 100px "Sofia Sans Extra Condensed Variable"', '700 20px "Sofia Sans Variable"'].map((f) => document.fonts.load(f, T.t1.join('') + 'Көк таш Aa').catch(() => 0))); label();
  if (!sc) { resize(true); hint.textContent = T.noGl; $('hit').hidden = true; root.classList.add('nogl'); return; }
  resize('words'); setSeed((Math.random() * 2 ** 32) >>> 0); const m = /k=([0-9a-z]{1,7})\b/.exec(location.hash); if (m) { const n = parseInt(m[1], 36); if (n < 2 ** 32) { st.sent = true; setSeed(n); } } renew(true); bind(); last = performance.now(); if (!window.__manual) requestAnimationFrame(loop);
  window.kokTash = { st, strike, crack, sc, liquid, postcard, step: (dt, n = 1) => { for (let i = 0; i < n; i++) tick(dt); }, cols: COLS };
};
boot();
