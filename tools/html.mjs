// Обе страницы из одного шаблона и одних текстов: node tools/html.mjs
import { writeFileSync } from 'node:fs'; import { words } from '../src/words.js';
const meta = { ru: ['Stone. Разбей камень старше Земли', 'Три удара, и внутри жидкий космос. Он ведёт через каплю крови, ракушку и кольцо к Земле, и всё это правда про тебя.'], en: ['Stone. Break a stone older than Earth', 'Three hits, and a liquid cosmos pours out. It leads through a drop of blood, a shell and a ring to Earth, and all of it is true about you.'] };
const site = 'https://stone-cosmos.vercel.app/';
const page = (l) => { const t = words[l], p = l === 'ru' ? './' : '../'; return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${meta[l][0]}</title>
<meta name="description" content="${meta[l][1]}">
<meta name="theme-color" content="#d3d0c9">
<link rel="canonical" href="${site}${l === 'ru' ? '' : 'en/'}">
<link rel="alternate" hreflang="ru" href="${site}">
<link rel="alternate" hreflang="en" href="${site}en/">
<meta property="og:type" content="website">
<meta property="og:title" content="${meta[l][0]}">
<meta property="og:description" content="${meta[l][1]}">
<meta property="og:url" content="${site}${l === 'ru' ? '' : 'en/'}">
<meta property="og:image" content="${site}og-${l}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><path fill='%23555049' d='M5 13 12 4l11 2 6 10-5 11-13 2-8-8z'/><path fill='none' stroke='%23ff8a3c' stroke-width='2.6' d='m13 4 3 9-5 6 4 10m1-16 12 3'/></svg>">
<link rel="stylesheet" href="/src/style.css">
<script type="module" src="/src/main.js"></script>
</head>
<body>
<header>
<a class="brand" href="./">${t.name}</a>
<nav><button id="sound" type="button">${t.soundOff}</button><a id="lang" href="${l === 'ru' ? './en/' : '../'}" hreflang="${l === 'ru' ? 'en' : 'ru'}" lang="${l === 'ru' ? 'en' : 'ru'}">${t.altName}</a></nav>
</header>
<main>
<div id="stage">
<h1 class="title" id="t1" aria-label="${t.t1.join(' ')}">${t.t1.map((x) => `<span aria-hidden="true">${x}</span>`).join('')}</h1>
<p class="title" id="t2" aria-label="${t.t2.join(' ')}" hidden>${t.t2.map((x) => `<span aria-hidden="true">${x}</span>`).join('')}</p>
<canvas id="c"></canvas>
<button id="hit" type="button" aria-label="${t.stone}"></button>
<p id="hint" role="status">${t.hit}</p>
<div id="end" inert>
<p><b id="no">${t.no}000 000.</b> ${t.mine}</p>
<div><button id="send" type="button" class="main">${t.send}</button><button id="save" type="button">${t.save}</button><button id="again" type="button">${t.again}</button></div>
</div>
</div>
${t.phrases.map((f) => `<section><h2>${f.lines.join(' ')}</h2><p>${f.note}</p></section>`).join('\n')}
<div id="tail"></div>
</main>
<noscript><p class="plain">${t.noGl}</p></noscript>
</body>
</html>
`; };
writeFileSync(new URL('../index.html', import.meta.url), page('ru')); writeFileSync(new URL('../en/index.html', import.meta.url), page('en'));
