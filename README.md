# Vayun Earthing website, version 3

Open index.html in a browser. No installation is needed.

- Business details and customer feedback: js/config.js
- Colours and layout: css/site.css
- 3D town and product models: src/. js/scene3d.js is built from src/app.js, so do not edit it by hand.
  Build: npm i three@0.170 esbuild, then
  npx esbuild src/app.js --bundle --minify --format=iife --target=es2022 --outfile=js/scene3d.js
- src/render.js only makes the pictures and videos in assets/renders.
