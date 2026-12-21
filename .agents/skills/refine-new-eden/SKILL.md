---
name: refine-new-eden
description: Polish existing New Eden panoramas, atlas artwork and navigation, lighting, motion, city notes or shared page styling. Use new-eden-quarter when adding a destination.
---

# Refine New Eden

Check the working diff and the relevant camera in `README.md`. Trace the requested detail to the painter, data or style that owns it. Keep changes local unless the request spans the city. Preserve direct opening from disk, classic script order and the existing canvas renderers. Match the surrounding two-space indentation, single-quoted JavaScript strings and small local drawing functions.

## Read the scene

New Eden is a green city cultivated in the desert. Show how people live there through shade, water, planting, transport and power. Preserve the view’s particular geography and scale.

| Camera | Static composition in `scripts/panorama/landscape.js` | Details in `scripts/panorama/motion.js` |
| --- | --- | --- |
| City Hall | `cityHall()` frames Council Square around the clock | `councilSquare()` draws banners, clock hands, light and pool reflections |
| City Heart | `court()` crops into the tower base | `fountain()` aligns rotors with the turbine housings and jets with the basin |
| West Gardens | `nursery()` faces the dunes, with no distant city blocks | `mills` anchors the blades. Roof glows follow the glasshouses |
| South Bank | `gardens()`, `lake()`, `viaduct()`, `foreground()` frame the full crest | `paintSun`, train, ferry, falls and reflections share the view |
| Canal Quarter | `market()` puts a smaller tower beyond the awnings | Ferries pass behind the quay. Walkers cross in front |

Start with the silhouette at native size. Use dark teal glass and recesses, warm sandstone with rust shadow faces, thin cream or gold sunlit edges, turquoise water and layered greens. Use the existing pixel steps, clipped highlights and small clusters of detail. Reserve soft gradients for effects such as sky, haze and lamplight. Check where a shadow, reflection or moving part should stop at the edge of a surface.

## Street art and motion

- `paintLandscape` builds a 640 × 360 base and a separate transparent `front`. `relight()` grades them into `background` and `trees`. In `draw(t)`, water and vehicles pass behind `trees`, while walkers and fireflies appear above it. Place an edit in the layer that gives the right overlap.
- Reuse `box`, `disk` and local drawing helpers. Keep transforms and clips inside `save()` and `restore()`. An extra seeded `rnd` or `pick` call can rearrange later plantings and windows. Keep unrelated sequences stable. Changes to `horizon`, `atlas`, `atlas-brushes` or `paintSun` also affect the map.
- When moving geometry, follow its coordinates into motion and lighting. Roof lamps, rotor hubs, reflections and pedestrian baselines can be specified separately. Before recoloring glass or the tower, inspect `grade()`. It tests the original pixels for visible panes and exempts specific beacon colors within bounds.

## Atlas artwork and navigation

- Work in `index.html`. The legacy `atlas.html` redirects. In `scripts/atlas.js`, follow `polar` and `urbanRadius` for the elliptical rings, `canalY` and `alongCanal` for banks and ferry routes. Keep the elevated railway, bridges and basins passable as vehicles move.
- `scripts/atlas-art.js` paints terrain, landmarks, foreground and lights. `landmark(x, y, kind)` uses a bottom-center anchor in 768 × 488 pixels. The skyline and moving actors sort together by `y`. Check occlusion before changing draw order. For lighting, trace `illuminate`, `nightGlow` and `tintedCanvas`. Opaque `#ffdda3` marks panes for recoloring.
- Registry `x` and `y` are percentages used by both pins and `scripts/scene-transition.js`. For label-only changes use `styles/atlas.css`. West Gardens raises its label with a leader line. City Hall offsets its label and diamond separately. Check the hit area and focus the footer link to confirm it highlights the right pin.

## Light and time

Use the existing 30 fps elapsed-time loop for motion. Keep seeded scenery and pixel processing in setup or relighting. A paused scene must redraw on a light change without advancing the simulation.

`scripts/city-light.js` owns the Jerusalem clock, moon and preview preference. Sundown and night both bring out lights and stars. Use `CityLight.isNight` for the quieter night schedule with fewer walkers, less frequent trains and no birds. A light preview leaves `CityLight.minutes` on real city time. Keep City Hall’s clock in sync via `city-minute-change` even when paused.

## Copy and page styling

Write short, calm observations in the present tense. Name the visible action first, then explain something the visitor might wonder about. A small change in the art can carry a story. At City Hall, the mayor’s lit office after dark gives the note a detail visitors can find. Keep the bearing consistent with the map.

Street `heading`, `description`, `view` and `detail` live in `scripts/districts.js`. The description also labels the canvas. Atlas notes live in `index.html`. When editing the map description, update the fallback and `data-city-label` template together. `scripts/city-name.js` expands `{city}` on load.

`styles/panorama.css` also styles the atlas. Match its deep green framing, gold rules, Georgia titles and links, monospace captions and compact system controls. For the pale notes panel, check `styles/city-notes.css` and `scripts/city-notes.js`. Keep `hidden`, `aria-expanded` and the toggle text in sync.

## Verify the affected behavior

Open the affected file directly. Match checks to the change.

- For art, compare the same view in `?light=daylight` and `?light=night`. Include `sunset` and `sundown` for lighting work. Inspect moving objects through a crossing and check shared painters on their other pages.
- For motion, try Pause, change the light, then Play. With reduced motion, expect a complete paused frame and immediate travel.
- For navigation or layout, go from atlas to street and back by keyboard and pointer. Check light carryover, notes open and closed, and widths on either side of 670px. Streets start centered and scroll sideways at 165% width on narrow screens. The atlas stays at 100%.
- Update the README if the camera description or documented behavior changed. Report what you checked and any visual checks still outstanding.
