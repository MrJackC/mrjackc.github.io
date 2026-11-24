# Technology showcase refinement — 2026-11-23

## Delivered
Five local Devicon SVG logo cards replace the compact text abbreviation strip. Editable application descriptions, frontend/backend labels, selected card edges, fine-pointer illumination/lift and an accessible HTML detail status. Selection updates the existing Three.js monitor content/accent and corresponding physical badge without resetting camera or motion. Same local logos also render on the model plaques. No new dependencies. Sources and MIT license in `public/tech/`.

## Verification
- Implementer: Astro check 43 files, zero errors/warnings/hints; lint 12 files clean. Reviewer found no product defects and made no source changes.
- Existing tests 4/4 pass. Root and `/preview-blog` production builds pass, 8 routes. All five HTML and serialized scene icon URLs honor the repository prefix; local files/license present. Other seven HTML pages omit scene/deck scripts. Final `dist` uses root paths.
- Scene chunk 563.48 kB / 142.44 kB gzip, versus previous 561.97 / 141.85. Existing Vite size advisory retained; scene remains lazily loaded only on home.
- Browser: every technology selects one card, updates the HTML detail and matching `data-rendered-tech`; mouse, touch, Space and arrow-key selection work. Keyboard focus outline is visible (3 px). Fine-pointer hover lifts the card 4 px and updates light position.
- Actual paused WebGL screenshot changes on selection (mean channel difference 0.715); frame counter remains 12 -> 12 across a 450 ms settled observation, playing=false. Reduced motion does not resume accidentally.
- Delayed scene module: selected Vue while host state=loading, then released request; scene became ready with Vue applied.
- Disabled WebGL: intentional static fallback, disabled scene controls, functional CSS card and HTML detail selection.
- Saved WEBGL_lose_context extension: lost context, selected Spring, restored context; state=ready and selected/rendered=Spring, playing=false.
- Dark and settled light WCAG A/AA scans: zero violations. Local logos all loaded. Widths 320/390/768/820/1024 have no page overflow or card-content overflow.
- Mobile touch scroll over model changes scrollY 164 -> 292. Selection while model is offscreen is applied when returning; JavaScript confirmed rendered.
- Restarted owned preview after builds to avoid stale Astro/Vite cache. Fresh ready WebGL scene advances frames 13 -> 14 over 500 ms, with no page errors or stderr. Owned server PID 21980 at completion.

## Artifacts and limits
Preview: http://127.0.0.1:4321/ . Screenshots: `.trellis/workspace/mrjason/previews/tech-stack/` (`before-desktop.png`, `desktop-hero.png`, `desktop-dark.png`, `desktop-light.png`, `mobile-dark.png`, `fallback.png`).

Task remains active for iterative personalization. No Git repository, commit, external publication or server provisioned. Recommendations for later: real project gallery/live links, monitor project previews/robot feedback, Ctrl+K navigation, curated article provenance/reading improvements. These are not implemented in this iteration.
