<div align="center">

# Stone

**A stone older than Earth. Break it and see what you are made of.**

[**Break the stone**](https://stone-cosmos.vercel.app/en/) · [Русская версия](https://stone-cosmos.vercel.app)

[Русский](README.md) · English

![The stone splits, a cosmos floods the screen, a star becomes a drop of blood, a shell, a ring, Earth and a stone again](docs/stone.webp)

</div>

Three hits, and a liquid cosmos pours out of a grey stone. Then come 28 screens of scrolling without a single cut: each object turns into the next one, and the last one is the stone again.

## The journey

| | | |
|:---:|:---:|:---:|
| ![The cracked stone](docs/1-stone.webp) | ![A drop of blood in space](docs/2-drop.webp) | ![Blood cells](docs/3-blood.webp) |
| **Stone.** Cracks spread from where you hit | **Drop.** A red star shrinks into it | **Blood.** A billion iron atoms in every cell |
| ![A shell built from cells](docs/4-shell.webp) | ![The corridor inside the shell](docs/5-tunnel.webp) | ![A ring and two neutron stars](docs/6-ring.webp) |
| **Shell.** Cells turn white and settle on a spiral | **Corridor.** Mother-of-pearl slowly becomes gold | **Ring.** Two neutron stars collide behind it |
| ![Earth inside the ring](docs/7-through.webp) | ![Earth with golden cracks](docs/8-earth.webp) | ![The stone with golden seams](docs/9-end.webp) |
| **Through.** A planet appears in the ring | **Earth.** Golden cracks spread from Bishkek | **Stone again.** Older than Earth, and so are you |

## What you can do

- **Hit, turn, press.** Spin the stone by hand, pop the drop, fly into the shell and through the ring.
- **Scroll back.** Every position is computed from the scroll, so the journey works both ways.
- **Send your cosmos.** The colours and the nebula come from where and when you hit. A friend opens the link, breaks the stone and sees yours.
- **Save a postcard** with the stone's number and every object of the journey.
- **Listen.** Knocks, cracks, a heartbeat in the blood, the sea in the shell.

![On a phone](docs/phone.webp)

## How it is made

There are no photographs, models or sound files in this project. Everything is made in the browser as the page loads.

| File | What it does |
| --- | --- |
| [`src/stone.js`](src/stone.js) | Shapes the stone with a formula and splits it into 15 pieces. The cracks run exactly where it will come apart |
| [`src/shaders.js`](src/shaders.js) | Nebula, stars, words made of points, rock, Earth, liquid, the final frame |
| [`src/worlds.js`](src/worlds.js) | Drop, cells, shell, ring, Earth: where they sit on the scroll and how the camera flies |
| [`src/shaders2.js`](src/shaders2.js) | Blood, mother-of-pearl, gold, the air around the planet |
| [`src/liquid.js`](src/liquid.js) | Drops, the stream and the pool with its wave |
| [`src/sound.js`](src/sound.js) | Sounds built from noise and pure tones |
| [`src/main.js`](src/main.js) | Hits, turning, scrolling, the link, the postcard |

A few places worth a look:

- **Earth and the stone are the same mesh.** Vertices slide from a sphere to the stone, so the golden cracks stay where they are.
- **The shell follows a logarithmic spiral.** Each turn is three times larger than the one before, so the flight along it always feels equally fast.
- **Words are made of 26 thousand points** taken from the letters of an ordinary font. On a light background the same points become ink.
- **Quality adjusts itself:** if frames slow down, the scene quietly gets lighter.

There is a calm mode for people who turn animation off in their system, full keyboard control, and a plain text page for browsers without WebGL 2.

## Run it

```bash
npm install
npm start      # http://localhost:5186
```

Texts live in `src/words.js`; run `node tools/html.mjs` after changing them.

To check it, run `npx vite build`, then `npx vite preview --port 5187`, and in another window `node tools/check.mjs`. The script opens the site in a real browser (its path is at the top of the file), hits the stone with a mouse, a wheel, keys and a finger, and walks the whole journey on different screens.

## Is it true?

- Iron and calcium are born in stars and scattered when they explode.
- One red blood cell holds about 270 million haemoglobin molecules with four iron atoms each. That is about a billion.
- Mollusc shells are mostly calcium carbonate.
- Gold is most likely made when neutron stars merge. One such merger was observed in 2017, GW170817.
- Earth is about 4.54 billion years old.

## Made by others

[three.js](https://threejs.org) (MIT), [Sofia Sans](https://fonts.google.com/specimen/Sofia+Sans) (OFL), continent outlines from [Natural Earth](https://www.naturalearthdata.com) (public domain).
