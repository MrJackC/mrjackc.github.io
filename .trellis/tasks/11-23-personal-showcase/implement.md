# Implementation plan

## Boundary
Import upstream app and author custom config/components/styles/routes/content/deployment docs. Existing Trellis scaffolding is untouched by product implementation. Main agent owns task/spec artifacts, supplied public/media photos and browser QA. Implementer owns product source and README. Reviewer may fix product defects after implementation handoff.

## Ordered steps
Ninth iteration (current — scroll-led robot character story):
1. Inspect the homepage and current robot/scene contracts. Add an original 2–2.5 viewport story using the existing robot/workstation, with ordinary-flow identity and confirmed technology chapters followed by a physical-to-hologram reveal and a clean handoff into existing projects.
2. Bridge bounded scroll progress through durable scene-host state into the existing scene RAF. Interpolate idle robot pose/material/scan treatment there; do not add an independent RAF/timer. Preserve command ownership, latest selection, pause, reduced-motion, hidden/offscreen, lazy-load, context recovery, picking, and teardown.
3. Ensure chapters and navigation stay readable without JavaScript/WebGL; make the scroll entirely native and adapt the visual stage for narrow phones without horizontal overflow or forced snapping.
4. Implementer runs check/lint and reports files/tests plus any lifecycle caveats. Main verifies actual desktop/mobile WebGL behavior, scroll start/mid/end and reverse scrolling, command/selection interaction mid-story, paused/reduced-motion/no-WebGL, routes/base paths and no console errors. Checker reviews the diff and runs the required checks/builds.
5. Main records verification and updates project contracts/specs. Keep local preview available for feedback; do not commit or publish.

Eighth iteration (completed):
1. Redesign only the homepage fullstack walkthrough as a request lab: editable idea input/scenarios, payload/request preview, service topology, bidirectional packet path and trace/response inspector; preserve existing detail-only frontend walkthroughs.
2. Implement serial, cancellable finite state transitions with normal/400 validation/422 business rejection branches and current input data. Maintain no-JS SSR information, Enter/button operation, stage inspection and reduced-motion behavior.
3. Deliver cinematic but legible tech styling using local logos/SVG/CSS, responsive mobile topology and truthful local-simulation copy; no API/dependency.
4. Implementer runs check/lint/tests and hands off. Main browser-checks visible progression, exact branch behavior, repeated run/cancel/reset, keyboard/mobile/reduced-motion/no-JS, themes and content safety. Reviewer performs full-scope cross-layer check and sequential repository-prefix/root builds, then hands off for main preview restart.
5. Main updates feature contract/verification/journal, leaves preview running for feedback. No commit/archive/external publish.

Seventh iteration (completed):
1. Refactor robot articulation locally and add bounded eye/head attention, expression, idle sleep/wake. Preserve original composition and all scene lifecycle gates.
2. Add typed finite wave/high-five/spin/charge actions and compact accessible controls; use latest-action replacement and representative paused poses.
3. Add robot hand holographic technology presentation synchronized with existing selection; project mode dismisses it. Reuse local logos and track all GPU resources.
4. Implementer runs check/lint and hands off; main performs real desktop/mobile/reduced-motion WebGL and interaction QA. Reviewer checks lifecycle/state transitions, tests and sequential base/root builds. Avoid dev restarts/builds until handoff coordination.
5. Main restarts owned local preview after builds, verifies actual animation, records screenshots/spec/verification/journal; task remains active for user feedback.

Sixth iteration (completed):
1. Extend sample project details and add three static `/projects/[id]/` routes. Reuse large preview component, wire gallery/main palette to details and back links, preserve concept labeling.
2. Build finite, local architecture-request walkthrough with clickable nodes, stage inspector and replay/reset; homepage full-stack Vue/Spring/Java demonstration plus truthful per-project frontend/full-stack architecture on details.
3. Add real Three.js picking for monitor/plaque/robot, drag/touch safeguards, HTML equivalents and event-driven tech-deck sync. Preserve paused/reduced motion, context recovery, lifecycle and layout.
4. Build typed curated-resource starter collection, category/tag/search/empty/reset behavior, no-JS readable cards, nav/home/palette integration. Verify public resource sources without copying articles.
5. Implementer hands off stages for browser QA and runs check/lint. Reviewer reviews changed scope and runs appropriate tests/root and repository-prefix builds sequentially in normal dist. Main restarts owned preview only after all builds, checks actual WebGL and saves visual artifacts.
6. Update specs and records; keep local preview running for user feedback. Deferred recommended features remain deferred.

Fifth iteration (completed, user approved all four; use sample projects):
1. Implement shared typed project data, three explicitly labeled concepts with original local SVG UI previews, premium gallery cards and accessible large-image dialog; optional real demo/source URL actions only when configured.
2. Integrate project screenshot projection into the existing monitor, local selector beside the scene and explicit gallery projection action. Preserve technology mode, scene lifecycle and paused rendering; restrained robot response only when motion is enabled.
3. Add progressively enhanced one-time staggered entrances and bounded decorative parallax. Preserve no-JS visibility, keyboard access and reduced motion.
4. Add global Ctrl/Cmd+K command palette with visible trigger, metadata search over articles/projects/nav, theme action, robust keyboard/IME/empty-state/modal focus behavior, and production draft/base-path correctness.
5. Implementer runs check/lint; main checks each delivered visual stage. Reviewer reviews code and tests/builds root + subpath sequentially (main restarts owned dev after builds). Main exercises all interactive flows and captures final screenshots.
6. Update actual specs, verification notes and journal. Keep preview running for feedback; no external publication or Git initialization.

Fourth iteration: upgrade the technology strip with local vector brand logos, polished selectable cards and meaningful monitor/badge selection. Implementer owns all product files and logo attribution; main owns task/spec artifacts and browser QA. Add keyboard/touch selection, fine-pointer restrained glow, reduced-motion and useful HTML fallback. Preserve lazy loading, selection-before-init, paused rendering and scene teardown. Run lint/type checks; reviewer runs targeted code review plus test/build. Main validates dark/light desktop/mobile, real WebGL selection and paused/reduced-motion selection, missing WebGL, base-path assets and captures screenshots. No new backend, dependencies, public deployment or unrelated feature implementation.

Third iteration: user explicitly requested real Three.js model/animation. Replace the existing 2D orbital implementation with an original floating geek workstation using Three.js, add meaningful drag/pause/reset interactions, local fallback and lifecycle/performance handling. Implementer owns hero component, new client scene module, scoped styles, dependency/lock, README; main owns artifacts/browser QA/specs; reviewer follows implementation for targeted defect fixes. Preserve previously verified routes/content contracts. Verify check/lint/test/build and actual desktop/mobile WebGL animation, reduced-motion/blocked-WebGL fallback, controls, JS errors and home-only lazy loading.

User feedback iteration: first prototype/check/build/browser workflows passed; redesign UI to dark-first premium geek direction before final review. Preserve behavior. Implementer owns all UI/CSS/layout/config; reviewer concurrently owns Markdown/RSS base-path fixes in astro.config.mjs, RSS, content schema and new targeted helpers/tests. Main coordinates and rechecks visual output.

1. Import upstream with license. Inspect components/content/url helpers, install dependencies.
2. Build custom shared shell, typed personal config, polished homepage, website cards, theme toggle and accessible QR contact.
3. Add coordinated blog list/detail, sample posts, search/filter and RSS/sitemap.
4. Configure GitHub Pages, optional Pages CMS and Chinese editing/deployment README.
5. Run type, authored-code lint and build; fix actionable failures without blanket upstream reformatting.
6. Run local server; browser-check desktop/mobile/theme/search/contact/article/navigation and capture screenshots.
7. Dispatch independent trellis-check review, update actual project specs, record results, leave preview running.

## Validation
- `npx --yes pnpm@9.14.4 check`
- Relevant non-mutating lint for authored code using upstream tooling.
- `npx --yes pnpm@9.14.4 build`
- Repository-subpath build verification; restore normal output for preview afterward.
- Browser at 1440px and 390px: no overflow/broken images, working links, dialog dismissal/focus, persisted dark mode, matching/empty search, mobile nav and article detail.

## Review and rollback
Ninth iteration complete: upgraded homepage into a full-viewport sticky 3-act scroll-led 3D narrative inspired by `david-hckh.com` while preserving our graphite/mint/lilac theme and original robot/workstation. Added articulated standing hero robot (legs/boots/thrusters/ear-pods), dual-pass world-Y GLSL Fresnel + scanline laser hologram shader with floating `[ ]` scan reticle, centered circular hologram pedestal (`000→100` live counter, perspective dot-grid floor, volumetric beam, rising particles), smooth scroll camera choreography + cursor parallax, curved hero peel-off veil, 3D-projected floating HUD callouts with interactive tech stack, and a sleek low-profile translucent HUD dock. Fixed Windows `MinAnimate=0` / `prefers-reduced-motion` sticky/scroll lockup so scrolling always drives the 3D narrative while explicit Pause cleanly freezes playback. Initialized Git (`main`) with a baseline commit prior to changes. Check/lint/tests, root + `/preview-blog` builds, home-only Three.js audit, and desktop/light/mobile browser verification all pass.

Eighth iteration complete: homepage-only request-trace lab with live payload/response inspection, 201/400/422 branches, cancellation and phone topology. Detail pages retain read-only walkthroughs. Check64/lint26/tests4 and both 12-page root/subpath builds pass; assets/links and home-only scene graph audits pass. Browser verified actual state branches, payload safety, keyboard, reduced/noJS, zero network, 320/390 mobile, desktop/light axe and fresh preview PID18940. See `research/architecture-trace-verification.md`.

Seventh iteration complete: robot attention/sleep/wake, finite wave/high-five/spin/charge, energy release and hand holograms delivered. Browser QA fixed mood-label state collision and paused-action selection cancellation; reviewer approved final source. Check64/lint26/tests4 and both12-page root/subpath builds pass. Desktop/mobile/pause/keyboard/touch/context/lazy/fallback/picking verified; final preview PID28120 at port4321. See `research/robot-verification.md`.

Sixth iteration complete: project stories, finite architecture walkthroughs, actual model picking and curated collections delivered. Fixed and regression-checked filtered/repeated collection anchor navigation. Check62/lint24/tests4 pass; reviewer verified12 root/subpath static pages and production draft exclusion. Main verified actual raycasts, touch/drag safety, noJS/reduced motion, modal/history/filter behavior and dark/light/mobile; final preview PID20596 at port4321. See `research/next-showcase-verification.md`.

Fifth iteration complete: all four approved features delivered sequentially. Type/lint/tests and independent review pass; browser confirms project dialogs, rendered monitor images, race/recovery/paused behavior, progressive motion/no-JS, metadata palette navigation/IME/modal/theme and mobile/light/dark. Root/subpath production builds with real draft canary pass. Preview restarted, PID24408 at completion. See `research/portfolio-verification.md` for evidence and final screenshots. Real project/contact replacement remains user-editable.

Fourth iteration complete: logo deck and monitor/plaque selection implemented, independent review passed, root/subpath build and actual desktop/mobile WebGL/browser checks passed. See `research/stack-verification.md`. Preview restarted at port 4321. Task stays active for ongoing visual feedback and real personal content.

No pre-existing app to migrate. Preserve upstream provenance. Do not commit downloaded seed, local QA output, dependencies, build output or secrets. External deployment is out of scope.
