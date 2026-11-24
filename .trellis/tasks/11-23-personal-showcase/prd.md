# Personal showcase and blog preview

## Goal

Build a polished Fuwari-based personal homepage with website cards, QR contact dialog, and a working blog for local visual review. Homepage prioritizes personal presence, while blog is a separate section.

## Reference-led homepage redesign exploration (2026-11-24)

The user likes the scroll-driven 3D presentation on https://david-hckh.com/ and asked if the homepage's scrolling, 3D model and animation can be recreated. Treat the reference as interaction/design inspiration; use this site's own identity, original 3D assets and content rather than the reference author's model, logo, exact copy or artwork.

Repository facts: the homepage currently starts with an 886px desktop hero containing an ordinary-flow 590px Three.js workstation (monitor, keyboard, robot, platform and tech plaques), followed by technology cards, the new request trace lab, sample project gallery, about, articles and collections. The scene currently idles and responds to direct controls; it is not scroll-linked. Prior feedback explicitly liked the robot/workstation and asked to preserve the blog and static GitHub Pages deployment.

Reference inspection (HTTP200, 2026-11-24): one full-viewport WebGL canvas is pinned through roughly 2.5 viewport lengths of the About narrative. Scroll changes a seated desk avatar into a forward-facing character, then a cyan scan-line hologram on a circular pedestal while identity/skills copy appears around it; project cards follow as the scene releases into the rest of the page. The reference uses its own cream/navy/orange visual identity and authored avatar/scene. Its mobile page adapts the same motif without horizontal overflow.

Planning decision resolved by the user: preserve and improve the existing robot, using the reference's staged 3D character reveal as interaction inspiration. Use an original scroll-led physical-to-hologram presentation and retain the site's own identity, assets and existing routes.

## Requirements

- Chinese-language personal showcase with branded navigation, expressive hero, biography, website cards, featured articles, and contact area.
- Actual Fuwari foundation with MIT attribution and Markdown content pipeline.
- Blog list, article detail, search/filter, original sample posts, categories/tags, RSS.
- Accessible QR/contact dialog; native keyboard dismissal and mobile sizing. Personal QR, email, and handles are unknown: do not invent accounts. A real website QR may be labeled as a demo.
- Responsive design, persistent light/dark toggle, reduced-motion support, functional mobile navigation.
- Typed editable personal/site/contact configuration and Chinese customization README. Optional Pages CMS schema and GitHub Pages workflow are prepared but not connected/published.
- Running local preview and desktop/mobile screenshots for review.
- User now explicitly requests visible 3D-library animation comparable in presentation to the right-side model on https://threejs-journey.com/. Replace the subtle 2D projected orbital hero with a genuine Three.js/WebGL original modeled scene, obvious continuous motion, material/light/shadow depth, and drag interaction. Preserve existing blog, contact, theme and static hosting behavior.
- User supplied actual professional positioning: a full-stack developer using Java, Spring, Vue, JavaScript and CSS. Display this identity prominently on the homepage and a configurable tech-stack presentation; integrate these technologies into the modeled workstation/screens/badges. Do not invent proficiency percentages, employment, years, or extra technologies.
- User asked to use david-hckh.com as visual inspiration for its 3D character and scrolling presentation, then clarified to refine the existing robot character. Adapt that interaction using the existing original robot/workstation: a short scroll-led homepage story should evolve the robot from its physical material pose into an original luminous scan/hologram presentation as identity and the confirmed stack are introduced. Keep the site's graphite/mint/lilac identity, existing workstation, editable example projects and all blog/site content; do not copy the reference character, scene, art, text or brand.

## Acceptance Criteria

### Request-trace interaction upgrade (eighth iteration, delivered)
User called the existing "一个想法，如何走过前后端" animation low and asked for more technology feel and interaction. The current four cards and thin one-way connector pulse do not make request/response ownership or payload flow visible.
1. Upgrade only the homepage full-stack walkthrough into a polished request-observability lab: editable idea title, explicit local-send action, request method/path/body, animated directional request and return path, progressive layer focus, and live trace/result inspector.
2. The demo follows Vue → Spring request validation/controller → Java business logic inside that same Spring service → Vue response. A normal request visibly travels forward then returns. Empty title stops at Spring with an honest local validation error; an explicit simulated business rejection reaches Java and returns an error response.
3. Selecting each node shows that stage's explanation and code using the current payload/value. Editing content, sending again, selecting a node mid-run, reset and repeated clicks cannot overlap stale timers/runs. Enter submits from the input.
4. Preserve SSR/readable no-JS descriptions, keyboard/touch and screen-reader access, responsive phone layout, reduced-motion (instant stage changes, no travel), static root and GitHub Pages compatibility. Keep the existing detail-page collection/interface flows correct and unchanged in meaning.
5. No real network request, JavaScript pretending to call Spring, persisted data, external model/assets, new dependency or unrelated route redesign. Visually fit the current graphite/mint/violet theme; use inline SVG/CSS and local tech marks.

### Robot companion expansion (seventh iteration, delivered)
User approved the recommended first three improvements in order: expressive attention, action panel, holographic technology projection.
1. Robot eyes and head follow fine-pointer movement with bounded smooth motion; blinking, a friendly expression and idle sleep/wake make the character readable. Touch and keyboard actions provide equivalent feedback.
2. A compact accessible action panel offers wave, high-five, spin and charge. Each action has a distinct finite motion and clear status, can be replaced without stacked animations, and returns to a coherent resting pose. Charge visibly combines levitation, energy rings, particles and a pulse.
3. Technology selection makes the robot present the matching local Java/Spring/Vue/JavaScript/CSS logo with holographic halo/scan effects; the monitor and readable HTML stay synchronized. Project mode dismisses the projection.
4. Preserve the approved workstation composition, camera/touch interactions, theme, lazy loading, fallback, cleanup and low mobile cost. Pause/reduced-motion stays respected; selecting actions or technology while stopped gives a representative still pose/status without enabling animation.
- Deferred: drag/play mode and site tour. No backend, new dependencies or external deployment.

### Project stories, architecture and collections (current approved sequence)
User approved the recommended next four items in order: project detail pages, interactive full-stack architecture, direct 3D interaction, curated collections. Continue sample data preference.
1. Each existing project gets a static detail URL with image, problem/purpose, proposed technical choices, architecture and implementation highlights. All concepts remain clearly labeled, with no invented completed work or metrics. Gallery and command palette expose detail navigation; large preview still available.
2. A visible full-stack architecture demo shows Vue interface -> Spring request handling -> Java business logic -> interface response using light/data motion and clickable explanation nodes. Explicitly a local request-flow demonstration, not a live backend. Replay/reset and readable steps work with keyboard/touch and reduced motion. Frontend-only project concepts must not falsely claim a Java backend.
3. The modeled monitor, technology plaques and robot support direct click/tap: current project opens large preview; plaque selects matching technology; robot acknowledges. Distinguish drag from click and preserve normal page scroll/camera controls. Equivalent HTML controls remain available for keyboard and unavailable WebGL. Paused/reduced-motion choice remains respected.
4. A curated collections page lists useful public article/documentation/open-source/tool resources with publisher/source link, tags and an editable short recommendation. Search plus category/tag filters, empty/reset, usable no-JS content, navigation and palette integration. Clearly presented as editable starter recommendations; no fetched full copyrighted articles, fabricated authors or private accounts.
- Keep static GitHub Pages compatibility, current themes, personal config, prior project/tech/command interactions, draft exclusion, and repository prefixes.

### Portfolio and navigation expansion (user approved sequence 1–4)
User explicitly approved implementing all four recommendations and chose sample projects first, to replace later.
1. Project gallery: polished screenshot cards, project purpose and technologies, working large-image previews and optional live/source links from typed editable data. Sample projects visibly marked; missing real URLs must not produce fake links or claims of deployed applications.
2. 3D project previews: selecting a project projects its local screenshot onto the existing monitor, with a restrained robot response/screen transition when motion is enabled. A selector near the monitor makes the effect easy to see. Technology mode remains available; project selection also works while paused/reduced-motion and before lazy initialization. Accessible HTML selection and large preview remain useful without WebGL.
3. Scroll motion: restrained one-time staggered section/card entrances plus a subtle decorative background parallax where appropriate. Reading content remains calm, all content stays visible without JavaScript, and reduced motion settles all new effects.
4. Command palette: desktop Ctrl+K / Cmd+K and a visible mobile/desktop trigger open a keyboard-accessible dialog. Search real article metadata, sample project entries and navigation; support theme action, arrows/Enter/Escape, empty state and focus restoration. Production drafts excluded; all links honor repository base.
- Preserve technology deck, existing blog/search/contact/theme, home-only Three.js loading and static hosting.
- Validate desktop/mobile/light/dark, keyboard/touch, no JS/reduced motion, paused/context-lost scene behavior, real root/subpath builds and production command search index.

### Technology showcase refinement
- Replace the text abbreviation strip with recognizable local Java, Spring, Vue, JavaScript and CSS logo cards, readable application descriptions and polished dark/light styling.
- Pointer hover provides restrained illumination/lift; keyboard and touch users can select the same technologies.
- Selecting a card updates the existing 3D monitor and corresponding badge. Selection remains useful in HTML when WebGL is unavailable and renders correctly while motion is paused.
- Preserve the approved workstation composition, reduced-motion behavior, mobile scrolling and static GitHub Pages deployment. No invented proficiency scores or extra technologies.

### Scroll-led robot character refinement (ninth iteration)
1. Extend the existing homepage Three.js robot into a short, roughly 2–2.5 viewport scroll story. The original robot/workstation remains the visual anchor; scroll progress introduces the developer identity and Java/Spring/Vue/JavaScript/CSS, then shifts the robot from its physical material look into a distinctive cyan/mint holographic scan treatment before releasing naturally into the existing project/blog content.
2. Use the existing scene RAF and lifecycle. Scroll only updates a bounded progress target; no second render loop, unbounded animation, or external model/library. Keep the existing robot commands, technology/project selection, camera controls, selection-before-load behavior and context recovery coherent while scroll owns the presentation pose.
3. Use original art and the site's existing visual language. The reference informs the staged character reveal and pacing only; do not reproduce its avatar, set, colors, prose, layout assets or brand.
4. Keep all story copy and navigation usable without WebGL/JavaScript. Provide a calm static robot fallback and ordinary-flow identity/stack content; do not hide content behind scroll completion.
5. Respect reduced motion (static representative presentation), paused state, hidden/offscreen lifecycle, keyboard/touch navigation and narrow mobile widths. Scroll must remain native and vertical; no horizontal scroll hijack or forced snap.

- [ ] Homepage is visually polished at desktop and mobile widths without overflow or missing images.
- [ ] Navigation, website links, article links, search/filter, theme toggle and QR dialog work.
- [ ] No fake personal account, metric or contact is represented as real; examples are documented.
- [ ] Type/lint/build checks and root/subpath route verification pass.
- [ ] User gets a working local preview URL and customization instructions.
- [ ] Right-side hero renders actual 3D geometry with visible animation, pointer/drag interaction and usable pause/reset controls; reduced-motion and unavailable WebGL have intentional fallback behavior. No external model download is required at runtime.
- [ ] Java, Spring, Vue, JavaScript and CSS are clearly visible as the owner's full-stack technologies in accessible HTML and reflected in the 3D presentation, sourced from one typed configuration.

## Notes

- User explicitly approved building the previously proposed prototype: “好 你先帮我搭建一个 我看看效果吧”. This authorizes task creation and local implementation; final identity/assets can wait until visual review.
- After reviewing the working first preview, user requested a more premium, cool geek aesthetic: “效果还可以 但是缺少一点高级感 作为一个极客 最求的是酷炫”. Iterate on the same running prototype with dark-first technical styling, purposeful interactive hero and polished motion; preserve the existing content and functional requirements.
- Workspace currently has Trellis scaffolding only, no app or Git repository.
- Out of scope: external publication/repo creation, backend/auth/database, scraping, fake metrics, verified ownership of social profiles.
- Deferred: real avatar, biography, QR images, domain, final colors/content; all remain editable after preview.
