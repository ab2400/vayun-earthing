# 3D source

The pages load `js/scene3d.js`, which is built from the files in this folder. You only need this folder to change the 3D scene or the product models.

- `journey.js`: the building, storm, conductor, soil and camera on the home page
- `models.js`: the three products
- `viewer.js`: the turnable product viewer
- `common.js`: shared materials and helpers

To rebuild, from the website folder:

    npm install --no-save three@0.170 esbuild
    npx esbuild src/app.js --bundle --minify --format=iife --target=es2022 --outfile=js/scene3d.js

Do not upload `node_modules` or `src` to the web server.

`assets/renders/film.mp4` and the product pictures were rendered from the same scene with `Vayun3D.initFilm`.
