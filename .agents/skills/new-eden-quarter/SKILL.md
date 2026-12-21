---
name: new-eden-quarter
description: Add a street view to New Eden as a new district or quarter, from the seeded panorama and city notes to the atlas pin and return trip. For changes to an existing destination, use refine-new-eden.
---

# Add a New Eden quarter

Start with the Cameras table in `README.md`, the current `scripts/districts.js` and the nearest existing view. Check the working diff for changes to shared code and copy. Keep the site directly openable from disk with relative paths, classic scripts and local canvas art.

## Choose a place and a sightline

Place the camera on the atlas before drawing. Power and business cluster around the thermal tower, apartments fill the rings, and garden villas sit beyond the canal. Decide what people do here, which way the visitor faces and what lies between them and the horizon.

Give the view a recognizable silhouette and an everyday detail that explains the place. In Canal Quarter, ferries pass striped produce stalls and the tower is small in the distance. In West Gardens, the tower is behind the visitor and wind turbines mark the dunes. Let geography decide which city motifs appear.

## Connect the page

1. Use one unique kebab-case ID for the file stem, registry and renderer. Reserve `atlas`, `horizon` and `atlas-brushes` for the renderer. Copy `city-hall.html` to `<id>.html`. Update the title template and fallback, brand subtitle, body `data-district` and return link. Keep `href="index.html"` with **the new district’s ID** in `data-scene-link` so the camera zooms back to the right spot.
2. Keep the shell’s script order, 640 × 360 canvas, empty notes fields and control hooks. In particular, `scripts/districts.js` registers its navigation builder before `scripts/city-light.js` applies the light preference to links.
3. Insert one entry in `scripts/districts.js` in the desired navigation order. It supplies the title, notes, canvas label, links to other districts and atlas pin. Use `id`, `name`, numeric `x` and `y` percentages from the atlas’s top left, and the four note fields below.

| Field | What to write |
| --- | --- |
| `heading` | A short place or scene title, like “The floating market”. |
| `description` | One or two concrete, present-tense observations. This doubles as the canvas’s accessible description, so identify the subject without relying on the other fields. |
| `view` | A bearing like “Looking northwest” or a position like “At the center”. |
| `detail` | A second thought about how the place works or connects to its neighbors. The market note tells us how produce arrives. |

## Paint the street

- In `scripts/panorama/landscape.js`, add a fixed positive integer seed for the ID in `paintLandscape`. Add a local painter and dispatch to it after `desert()`, before the final `else nursery()`. Check whether the default distant city belongs on this horizon.
- Build from far to near. Use `box` for pixel-aligned rectangles, `disk` for stepped curves and the existing helpers for planted roofs, arcades and palms. Use sandstone faces, rust shadows, narrow gold highlights and deep teal recesses. Keep the focal point readable in the middle of the frame where narrow screens start. Use seeded `rnd` and `pick` for variation.
- Paint any foreground that should hide moving objects in the cleared pass copied to `front`. Preserve the returned `scene`, `front`, `windows`, `falls`, `rail` and `mills`. Check helper assumptions before reuse. For example, `cascade()` and `water(t)` share a fixed waterline.
- In `scripts/panorama/motion.js`, check the final `else` in the district dispatch. If it still draws rotors for every unmatched ID, guard that loop with `district === 'gardens'`. Otherwise even a still plaza gets spinning blades. Check the shared stars, moon and streetlamp positions against the new buildings. Add any local movement to `draw(t)` using its elapsed time, behind or in front of `trees` as appropriate. Keep static painting and grading outside the frame loop.

## Place it on the atlas

`index.html` is the map. `atlas.html` redirects. The registry places the pin and aims both transitions via `scripts/scene-transition.js`. The map artwork is separate.

- If the quarter needs a visible landmark, follow City Hall’s `landmark` branch in `scripts/atlas-art.js` and its placement in the `skyline` list in `scripts/atlas.js`. Anchor the sprite at its bottom center in 768 × 488 map pixels. Check which buildings, trains or boats pass in front when sorted by `y`.
- Aim the pin at the visible destination. Adjust a crowded label in `styles/atlas.css` using the Gardens offset pattern so the zoom target stays put. Check the 25% pin hit areas and the mobile last-link rule when the number of destinations changes.
- Add a linked row to the README Cameras table. If the city overview changes, update the relevant notes and both `aria-label` and `data-city-label` in `index.html`.

## Check the trip

Open `index.html` directly. Hover and focus the footer link and pin, enter the new street and return through City Atlas. Also reach the new street from a neighbor. Check the title, notes, zoom target and light selection across travel. Try `?light=daylight`, then switch through sunset, sundown and night. Change light while paused. Auto follows the Jerusalem clock. Check Play resumes and reduced motion starts paused with no camera transition.

At 670px or narrower, check label collisions, navigation wrapping, the initial centered crop, both swipe edges and the open notes panel. Revisit West Gardens for its rotors and any other camera affected by shared changes.
