# Project stories, architecture, picking and collections — 2026-11-23

## Delivered
1. Three static project stories with editable problem, design choices, highlights and architecture; proposal labels retained. Gallery/palette main links lead to details; image links and scene share `ProjectPreview`/`openProjectPreview`.
2. Homepage and Orbit full-stack request walkthrough, plus truthful frontend walkthroughs on Shelf/Form details. Native node selection and finite replay/reset; Spring endpoint and Java logic are inside one service. Local demonstration never issues or persists backend requests.
3. Real Three.js monitor/plaque/robot picking with occlusion and click/drag safeguards; synchronized HTML card selection and keyboard-equivalent actions. Paused greeting remains status feedback.
4. Curated-resource page with7 official starter resources, publisher/source/recommendation, combined category/tag/search, empty/reset and palette/home/navigation entry.

## Browser evidence
- All3 detail URLs show expected titles/back anchors and work with large-preview/Escape/focus restoration. No detail page requests scene module. Native palette detail navigation and Back work; dark/light accessibility scans zero violations;320px detail width no overflow.
- Architecture node2 displays Java business explanation; reset cancels pending run and stays step0 after1200ms. Run reaches final step3/completion; keyboard node selection stops running. Normal motion shows `architecture-travel`; reduced motion runs no path travel. No-JS all4 descriptions remain visible. Mobile320 no overflow; architecture axe zero violations.
- Actual mouse clicks at visible scene coordinates picked all5 technology badges and updated matching HTML aria-pressed; robot click increments greeting count while playing remains false; monitor in Shelf mode opens correct project modal.127px drag does not open modal or activate another target. HTML Enter screen/greeting alternatives work.
- Mobile touch scroll across model scrollY164 ->269 without pick or dialog. Context loss still permits HTML project preview; restoration allows Vue badge picking with paused state retained.
- Collection category=frontend + tag=基础 + text=` MDN  CSS ` yields1 expected resource; unknown text gives0/7 empty; reset restores7. All7 cards remain visible without JavaScript. No scene request on collection page.
- Verified all7 official public source URLs via HTTP200 (HEAD with redirects) on2026-11-23; Vue canonical path `/guide/introduction`, Spring Boot docs, MDN JS/CSS, Three.js docs, Vite guide and Fuwari repository.
- Collection dark/light WCAG A/AA scans zero violations;320/390/768/1024 document width equals viewport, header controls within viewport.
- Found/fixed filtered-anchor bug: backend filter hides Vue, then palette Vue navigation previously kept it hidden. Now `navigateTo()` emits same-document intent even if hash unchanged; collection owner reveals/focuses/scolls target. Repeated same-hash test passes twice; Back/Forward focus correct Vue/CSS resource. Source review confirms no close-event focus stealing.

## Quality and delivery
Latest implementer Astro check62files zero errors/warnings/hints; lint24files pass; reviewer reran existing tests4/4 pass. Independent review found no further product blocker. Root and `/preview-blog` normal-dist builds pass:12 pages,19 command entries each. Every internal anchor/image/script URL and HTML fragment resolves; recursive dependencies on all11 non-home routes never reach the scene module. Three details have one shared preview and4 SSR architecture descriptions;7 collection cards SSR visible. Temporary draft proven ingested but absent from publication files/routes/palette/RSS/sitemap; fixture removed and final source/cache/dist canary scan clean.

Chunks: scene567.76kB /144.00kB gzip; palette2.76/1.18; collections1.73/0.84; shared preview9.73/3.49; anchor navigation0.55/0.36. Vite scene size advisory retained; scene remains home-only lazy.

Final owned preview restarted after builds: PID20596, http://127.0.0.1:4321/ . Actual ready WebGL advances frames14->22 during greeting observation; paused project image subsequently loads correctly. Fresh homepage dark/light axe zero violations, no page errors or stderr. Fresh detail walkthrough completes, and collection filtered destination becomes visible/focused after command navigation.

Screenshots under `.trellis/workspace/mrjason/previews/next-showcase/`: `homepage-final.png`, `architecture-desktop-final.png`, `architecture-mobile.png`, `project-detail-final.png`, `detail-mobile-stage1.png`, `collections-dark-final.png`, `collections-light.png`, `collections-mobile.png`. User's preference for editable samples persists; no real application deployment, backend, remote publication or Git initialization. Scope excludes GitHub feed, Now page and graphics-quality menu. Task remains active for iterative feedback.
