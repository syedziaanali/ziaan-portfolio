# Syed Ziaan Ali: portfolio

React + Vite + Tailwind CSS, with a small custom WebGL2 engine (no Three.js, no GSAP).

    npm install
    npm run dev      # local preview
    npm run build    # production files in dist/

A tested build is already in `dist/`. Upload that folder to Vercel, Netlify, GitHub Pages or any static host. Paths are relative, so sub-folders work.

## Change the content
Everything written on the site is in `src/data/content.js`.

- **Social links:** put real URLs in `me.socials`. Links appear in the menu and contact section only when a URL exists.
- **Project screenshots:** `import urban from '../assets/urbanpulse.webp'` at the top of the file, then add `image: urban` to that project.
- **Creative work:** same idea. Add the imported image as the third item in a `gallery` row.
- **Photo:** replace `src/assets/photo.webp` (720 x 1040).
- **Pacing:** `len` in `sections` is how many screens of scrolling each scene lasts. If you change it, the camera and character marks in `src/scene/director.js` need the same shift.

## Where things live
- `src/components/`: one file per section
- `src/lib/film.js`: scroll engine, panel fades, timeline, automatic resolution drop on slow devices
- `src/scene/director.js`: camera, character and prop choreography
- `src/scene/character.js`: rig, inverse kinematics, poses
- `src/scene/props.js`, `art.js`: 3D props and the painted placeholder artwork
- `tools/character.py`: sculpts the character and writes `characterData.js` (needs numpy, scikit-image and opencv-python)

Phones get a lighter scene (smaller shadows, lower resolution). `prefers-reduced-motion` stops idle motion, and browsers without WebGL2 get the text version with the photo.
