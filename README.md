# Dhatri Neerja · Portfolio

Personal portfolio of Dhatri Neerja, a B.Tech Computer Science (Data Science) student at DJSCE, Mumbai, working on LLM agents, NLP and machine learning.

It is a static site (plain HTML, CSS and JavaScript) told as one scroll story: **the life of a lotus**. It has four stages, and each one belongs to a set of chapters:

1. **Seed** (Prelude, Prologue, Research): deep under the river, a glowing seed rests in the mud and sends out gold roots. A stem grows up through the water past reeds, koi and shafts of moonlight while the five research steps play out beside it, then breaks the surface in a wash of light.
2. **River** (Work, Path): the lotus drifts down a moonlit river garden, past paper lanterns, fountains and a bridge.
3. **Waterfall** (Toolkit, Recognition): the river runs through a garden to the edge of a cliff. The lotus and a few paper lanterns go over with the water, fall into a misty canyon pool, and float on towards a torii gate.
4. **Temple** (Foundations, Epilogue): beyond the gate is a temple pond with stone lanterns, bamboo and a pagoda. Night turns to dawn, lotuses open around yours in a wave of gold glitter, and birds cross the rising sun.

Between sections the 3D story has the whole screen; at each section its text takes over the screen on a dark backdrop. A fixed bar at the top holds the section links, GitHub, LinkedIn, LeetCode and the résumé, and a segmented line along its lower edge shows the current stage (click one to jump to it). The lotus opens a little more as you scroll. Tap it to make it bounce, scatter pollen and bloom.

## Run it locally

You need [Node.js](https://nodejs.org) (version 18 or later). Once, in this folder:

```bash
npm install
```

Then, every time you work on the site:

```bash
npm run dev
# then open http://localhost:5173
```

Leave it running while you edit. Saving `index.html`, a file in `css/` or `js/` reloads the browser by itself. Saving a file in `src/` rebuilds the 3D story (`js/garden.js`) first, then reloads. Stop it with Ctrl+C.

The 3D lotus loads from Sketchfab, so it needs an internet connection. Without WebGL, the page still works and shows the text chapters.

## Project structure

```
index.html              page structure and most of the text
css/style.css           theme, layout and animations
js/main.js              content data (projects, roles, skills, research steps), scroll story and interactions
js/lotus.js             the 3D lotus (Sketchfab Viewer API)
js/garden.js            the 3D story (three.js), built from src/garden.js, src/underwater.js and src/falls.js
js/garden-models.js     the garden's 3D models, packed as base64 .glb
js/temple-models.js     the temple's 3D models (torii, pagoda, stone lantern, bamboo), packed the same way
src/garden.js           the river garden, the camera and the stage switching
src/underwater.js       the underwater act: seed, roots, stem, koi, reeds, light
src/falls.js            the waterfall and the temple pond at dawn
scripts/dev.mjs         the local preview server (npm run dev)
assets/Dhatri_Neerja_Resume.pdf   the résumé (public: keep the phone number out of it)
assets/resume-1.jpg, -2.jpg       its pages as pictures, for the on-page viewer: remake them when the PDF changes
```

## How the story works

- `js/main.js` turns the scroll position into a story clock, `window.STORY.t`, running from 0 to 5. Every element with a `data-t` attribute (the full-screen travel stretches and the section pages) pins a value of the clock to the moment it reaches the top of the screen.
- `src/garden.js` reads the clock every frame. It picks the underwater scene, the river or the waterfall and temple, moves the camera, keeps the subject (seed, stem or lotus) on the free side, and sets how far the lotus has opened.
- Each chapter has its own link, for example `index.html#research`. The links in the top bar (or its menu on small screens) jump between them.
- Visitors who prefer reduced motion get a calmer version, without the drifting and the word animations.

## Rebuild the garden

`npm run dev` rebuilds `js/garden.js` for you. To rebuild it once without the preview server:

```bash
npm run bundle
```

Commit the rebuilt `js/garden.js` with your change: the live site serves that file as it is and runs no build of its own.

## Put it online with Vercel

1. Sign in at [vercel.com](https://vercel.com) with GitHub, choose **Add New → Project** and import this repository.
2. Leave **Framework Preset** on **Other**, and leave the build command and output directory empty. Deploy.

From then on, every push to `main` updates the live site within a minute or so. A push to any other branch gets its own preview address, so you can try a change online before it goes live:

```bash
git checkout -b new-idea      # try something
git push -u origin new-idea   # Vercel posts a preview link for this branch
git checkout main && git merge new-idea && git push   # make it live
```

`.vercelignore` keeps the build tools and the `src/` sources off the live site.

## Credits

- 3D model: [Lotus Flower Blooming Animation](https://sketchfab.com/3d-models/lotus-flower-blooming-animation-771bfb8b865d47ba96b1ebb333029cfd) by Alexander Ruletik, based on [Lotus Flower](https://sketchfab.com/3d-models/lotus-flower-9e7321596cd74adba98e7f410fb65990) by Aamir Shah, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Garden models, via [Poly Pizza](https://poly.pizza): willow, bushes, flowers and rocks by [Quaternius](https://poly.pizza/u/Quaternius) (CC0); [cherry tree](https://poly.pizza/m/bk19zLgwVAW) by konta johanna, [tulips](https://poly.pizza/m/2zT-C10njmX) by Hugo Gibson, [fountain](https://poly.pizza/m/0YTMlW0CUHU), [bridge](https://poly.pizza/m/ccxRFIgIvIL) and [lily-pad lotus](https://poly.pizza/m/0-_GjMekeob) by Poly by Google, all [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- Temple models, via [Poly Pizza](https://poly.pizza): [torii gate](https://poly.pizza/m/07__lYTDdEH) by Hattie Stroud, [pagoda](https://poly.pizza/m/1zS7ucaAd4J) and [bamboo](https://poly.pizza/m/auVD_m-ugF0) by Poly by Google, [stone lantern](https://poly.pizza/m/0SguM8o_PMc) by Matt Newell, all [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- [three.js](https://threejs.org) (MIT) renders the garden.
- Fonts: [Bodoni Moda](https://fonts.google.com/specimen/Bodoni+Moda) and [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans), served by Google Fonts.
