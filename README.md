# Dhatri Neerja: portfolio (alt)

An alternative version of the portfolio, told as one raindrop falling from the sky to a pond. The main version is on the `main` branch.

- `index.html`, `app.css`: the page
- `src/drop.js`: the scroll story (WebGL2, no library), built to `drop.js`
- `src/*.blender.py`: the Blender scenes behind the lotus leaf
- `film/`: footage and frames

Run it: `python -m http.server 5210`, then open http://localhost:5210

Rebuild: `npx esbuild src/drop.js --minify --outfile=drop.js`

Footage: [Mixkit](https://mixkit.co). The water lily clip (`film/lily*`) is under Mixkit's Restricted licence (personal, non-commercial use), so please don't reuse it. Skies and lighting: [Poly Haven](https://polyhaven.com) (CC0).
