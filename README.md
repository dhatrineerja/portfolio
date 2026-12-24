# Dhatri Neerja · Portfolio

Personal portfolio of Dhatri Neerja, a B.Tech Computer Science (Data Science) student at DJSCE, Mumbai, working on LLM agents, NLP and machine learning.

It is a static site (plain HTML, CSS and JavaScript) told as one scroll story: **the life of a lotus**. It has five stages, and each one belongs to a set of chapters:

1. **Seed** (Prelude, Prologue): deep under the river, a glowing seed rests in the mud. Its roots spread out as gold threads with pulses running along them.
2. **Rise** (Research): a stem grows up through the water past reeds, koi, bubbles and shafts of moonlight, while the five research steps play out beside it.
3. **Surface** (Work): the stem breaks the surface in a wash of light, into a moonlit river garden. The lotus appears there as a closed bud.
4. **Bloom** (Path, Toolkit, Recognition, Foundations): the lotus drifts downstream past paper lanterns, fountains and a bridge, and opens a little more as you scroll.
5. **Stars** (Epilogue): seeds lift from the open flower into the night sky and become stars that draw a lotus constellation over the contact section.

A row of five dots on the right edge shows the current stage, and you can click a stage to jump to it. A soft glow (bloom) lights the underwater scenes and the star finale. Tap the lotus to make it bounce, scatter pollen and bloom.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

The 3D lotus loads from Sketchfab, so it needs an internet connection. Without WebGL, the page still works and shows the text chapters.

## Project structure

```
index.html              page structure and most of the text
css/style.css           theme, layout and animations
js/main.js              content data (projects, roles, skills, research steps), scroll story and interactions
js/lotus.js             the 3D lotus (Sketchfab Viewer API)
js/garden.js            the 3D story (three.js), built from src/garden.js and src/underwater.js
js/garden-models.js     the garden's 3D models, packed as base64 .glb
src/garden.js           the river garden, the star finale and the camera
src/underwater.js       the underwater act: seed, roots, stem, koi, reeds, light
assets/Dhatri_Neerja_Resume.pdf   resume for the download button (not in the repo: add your own copy)
```

## How the story works

- `js/main.js` turns the scroll position into a story clock, `window.STORY.t`, running from 0 to 5 and pinned to the chapters. It also sets which side of the screen the text leaves free.
- `src/garden.js` reads the clock every frame. It picks the underwater scene or the river, moves the camera, keeps the subject (seed, stem or lotus) on the free side, and sets how far the lotus has opened.
- Each chapter has its own link, for example `index.html#research`. The menu and the numbered rail on the right jump between chapters.
- Visitors who prefer reduced motion get a calmer version, without the drifting and the word animations.

## Rebuild the garden

The page needs no build step. Only if you change `src/garden.js` or `src/underwater.js`, rebuild `js/garden.js` with:

```
npm install three@0.159 esbuild
npx esbuild src/garden.js --bundle --minify --format=iife --legal-comments=eof --outfile=js/garden.js
```

## Deploy with GitHub Pages

Go to **Settings → Pages**, set the source to **Deploy from a branch**, choose `main` and `/ (root)`, then save. The site will be published at `https://dhatrineerja.github.io/portfolio/`.

## Credits

- 3D model: [Lotus Flower Blooming Animation](https://sketchfab.com/3d-models/lotus-flower-blooming-animation-771bfb8b865d47ba96b1ebb333029cfd) by Alexander Ruletik, based on [Lotus Flower](https://sketchfab.com/3d-models/lotus-flower-9e7321596cd74adba98e7f410fb65990) by Aamir Shah, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Garden models, via [Poly Pizza](https://poly.pizza): willow, bushes, flowers and rocks by [Quaternius](https://poly.pizza/u/Quaternius) (CC0); [cherry tree](https://poly.pizza/m/bk19zLgwVAW) by konta johanna, [tulips](https://poly.pizza/m/2zT-C10njmX) by Hugo Gibson, [fountain](https://poly.pizza/m/0YTMlW0CUHU), [bridge](https://poly.pizza/m/ccxRFIgIvIL) and [lily-pad lotus](https://poly.pizza/m/0-_GjMekeob) by Poly by Google, all [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- [three.js](https://threejs.org) (MIT) renders the garden.
- Fonts: [Bodoni Moda](https://fonts.google.com/specimen/Bodoni+Moda) and [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans), served by Google Fonts.
