# Technology deck QA

## Baseline
The existing homepage at port 4321 renders a genuine WebGL scene (`ready`) with no page errors. The stack strip currently has five text abbreviation boxes. Existing hero composition is user approved and must be preserved.

## Acceptance probes
- Desktop 1440 px: recognizable local logos, deliberate spacing and readable descriptions; compare dark and settled light themes.
- Select each technology with a pointer. Exactly one persistent selected state, corresponding HTML detail, matching monitor/badge content. A paused scene renders the selected content without restarting motion or changing the camera.
- Keyboard focus is visible; Enter/Space select. Touch uses the same selection and does not depend on hover.
- Reduced motion stays static after selection. Fine-pointer hover illumination does not run on touch/reduced motion.
- Delay lazy scene module, select a technology while waiting, then release: initialization must use latest choice.
- Block WebGL: all technology cards and HTML details still work; fallback stays intentional and scene controls disabled.
- Lose/restore WebGL context while paused and selected: selected state survives, scene returns ready, motion stays paused.
- Mobile 390 px and widths 320/768: no horizontal overflow or clipped controls; page scrolling across model remains possible.
- All local SVG logos load at root and `/preview-blog` build prefix, including paths serialized into scene data. Other routes remain free of scene requests.
- Check actual screenshot differences for monitor update; data attributes alone do not prove rendering.
- Run lint, type check, existing tests and build; restart owned preview after builds, then verify a fresh WebGL render.

## Boundaries
No new test suite for purely decorative CSS. Browser probes cover interaction and lifecycle behavior. Existing content-path regressions are retained. No real project data, contacts, public deployment or backend is invented.
