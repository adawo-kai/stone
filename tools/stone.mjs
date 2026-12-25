// node tools/stone.mjs — сколько треугольников в камне и сколько он собирается
import { makeStone } from '../src/stone.js'; for (const [a, b] of [[34, .085], [24, .11]]) { const t = performance.now(), s = makeStone(a, b); console.log(a, Math.round(performance.now() - t) + ' мс', s.reduce((x, c) => x + c.tris, 0), 'треугольников', s.map((c) => c.tris).join(' ')); }
