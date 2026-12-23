# Dhatri Neerja · Portfolio

Personal portfolio of Dhatri Neerja, a B.Tech Computer Science (Data Science) student at DJSCE, Mumbai, working on LLM agents, NLP and machine learning.

It is a static site (plain HTML, CSS and JavaScript, with no build step), designed like an editorial slide deck:

- **Cover:** a 3D lotus that blooms each time the cover opens. Drag it to turn it, hover to lift it, and tap it to make it bounce and bloom again.
- **Contents:** a numbered list that jumps to each section.
- **Sections:** Overview, Skills, Research & publications, Projects (results shown inside each project), Experience, Certifications, Education and Contact. An *About me* panel sits alongside them.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

The 3D lotus loads from Sketchfab, so it needs an internet connection.

## Project structure

```
index.html              page structure and most of the text
css/style.css           layout, theme and animations
js/main.js              navigation, interactions and data (skills, projects, research, experience)
js/lotus.js             the 3D lotus on the cover (Sketchfab Viewer API)
assets/lace-*.png       lace trims around the panels
assets/Dhatri_Neerja_Resume.pdf   resume for the download buttons (not in the repo: add your own copy)
```

## Navigating

- Use the icon bar, the ← / → keys, the ‹ › buttons, or the play button to tour every section.
- Every section has its own link, for example `index.html#projects`.
- A short opening animation plays once per browser tab. It is skipped for visitors who prefer reduced motion.

## Deploy with GitHub Pages

Go to **Settings → Pages**, set the source to **Deploy from a branch**, choose `main` and `/ (root)`, then save. The site will be published at `https://dhatrineerja.github.io/portfolio/`.

## Credits

- 3D model: [Lotus Flower Blooming Animation](https://sketchfab.com/3d-models/lotus-flower-blooming-animation-771bfb8b865d47ba96b1ebb333029cfd) by Alexander Ruletik, based on [Lotus Flower](https://sketchfab.com/3d-models/lotus-flower-9e7321596cd74adba98e7f410fb65990) by Aamir Shah, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Fonts: [Bodoni Moda](https://fonts.google.com/specimen/Bodoni+Moda) and [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans), served by Google Fonts.
