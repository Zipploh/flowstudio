# Motion graphics library (FlowStudio)

A local gallery of animated templates, modelled on the "motion graphics library" harness in the
reference video (26:00–31:00): a dark gallery page, category tabs with counts, a two-column card grid,
a scrubber on each card, a face-cam slot toggle, "Restart all", and a style panel
(Colour / Background / Card / Fonts + "Copy my pick").

## Run

```
node motion-library/server.js 8765
```
Then open http://localhost:8765/ (also set up in `.claude/launch.json` as `motion-library`).

## How it works

- `js/engine.js`: `MG.add({ id, cat, title, desc, dur, build(root, h) })`. `build` creates DOM once and
  returns `update(t)`, which is a pure function of time. That is what makes scrubbing, looping and
  frame-accurate export possible.
- `css/stage.css`: the 1920×1080 (or 1080×1920) stage, themes, backgrounds, card styles, font pairings.
  Graphics use only CSS variables, so every template follows the chosen style.
- `graphics/*.js`: the templates. `core.js` is the hand-built reference set; `batch-a.js` and `batch-b.js` follow it.
- `js/app.js`: gallery, tabs, playback, style panel, solo mode.

## Use / export

- **Open ↗** on a card opens `?solo=<id>&…style…` full frame: record it with OBS, or
- freeze a frame with `&t=2.5`, or
- step frames headlessly: in solo mode the page exposes `MGRender(t)` and `MGInfo {id, dur, fps}`, so a
  Puppeteer/Playwright script can render each frame at 30 fps, take screenshots and stitch them with ffmpeg.
- **Format: 9:16** switches every template to vertical (face-cam slot moves to the bottom).

## Add a template

Copy any block from `graphics/core.js`, give it a new `id` and `cat`, and keep `update(t)` deterministic
(no CSS transitions, timers or accumulated state). New categories show up as tabs automatically.
