# New Eden

Open [index.html](index.html) directly in a modern browser. No build, server, or network access is required. Hover or focus a district to highlight it, then click, tap, or press Enter to zoom in. On narrow screens, swipe across a street scene to see its edges. Use City Atlas to zoom back out.

## Cameras

| District | View |
| --- | --- |
| [City Hall](city-hall.html) | Council Square, the clock tower and reflecting pool |
| [City Heart](heart.html) | The tower base, turbine court and fountain |
| [West Gardens](gardens.html) | Glasshouses facing the western dunes |
| [High Gardens A3](high-gardens-a3.html) | A gallery facing the tower’s glass lifts, skybridge and five tiers of penthouse gardens |
| [South Bank](south-bank.html) | The original panorama looking north across the water |
| [Canal Quarter](canal-quarter.html) | The market looking northwest toward the distant tower |
| [East Marina](east-marina.html) | Houseboats moored along the eastern basin |
| Mayor’s Office | A hidden interior reached through City Hall’s right tower window |

## Project layout

- [districts.js](scripts/districts.js) defines the district names, notes, file stems and map coordinates. [scene-transition.js](scripts/scene-transition.js) uses those coordinates for both directions of travel.
- [atlas.js](scripts/atlas.js) draws the bird’s-eye transit simulation. [atlas-art.js](scripts/atlas-art.js) adds the sandstone cliffs, waterfalls, landmarks, foreground and street lighting. The old [atlas.html](atlas.html) URL redirects to the map.
- [landscape.js](scripts/panorama/landscape.js) draws seeded 640 × 360 scenery and foreground layers. The atlas also uses its desert, domes and sun tower.
- [motion.js](scripts/panorama/motion.js) caches street lighting and animates the moving elements. The street pages select their camera with the body’s data-district attribute.
- [wasm/render.blood](wasm/render.blood) is the Blood software rasterizer behind [wasm-runtime.js](scripts/wasm-runtime.js), which encodes Canvas2D calls into wasm so scenes render off the main thread’s native 2d path. [build-wasm.sh](scripts/build-wasm.sh) regenerates it; `scripts/wasm-binary.js` embeds the result and must not be edited by hand.

## Checks

Auto follows the Jerusalem clock. To preview lighting, append `?light=daylight`, `?light=sunset`, `?light=sundown` or `?light=night` to a page URL. The preview stays with that tab as you move between scenes. Changing the Light control also saves the default for new tabs.

When the scene shows a full moon, click it or focus it and press Enter or Space to hear a wolf howl. The effect uses an edited [U.S. Fish and Wildlife Service recording](https://commons.wikimedia.org/wiki/File:Wolf_howls.ogg) in the public domain.

Use **Ambience** to listen to the atlas or district’s soundscape. The original, synthesized loops are bundled with the site and start off by default. Your choice carries between scenes when browser storage is available, and only the focused scene plays. If your browser requires another gesture after navigation, use **Play ambience here**.

Check each district from the map and back. Try notes, pause and resume, keyboard navigation and a narrow viewport. Reduced motion starts each canvas paused and skips camera transitions.

To run the browser smoke test used by Pages, run `npm ci`, `npx playwright install --only-shell --no-remove chromium`, and `npm test`. On systems that use their own Chromium build, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its path and skip Playwright’s browser install. The test also compares wasm output against the native 2d context.

After editing the renderer, rebuild it with the Blood 0.0.26 toolchain: `PATH="$HOME/.blood/bin:$PATH" sh scripts/build-wasm.sh`. It writes `dist/neweden.wasm` (a build artifact, not served) and refreshes the embedded `scripts/wasm-binary.js` the pages load.
