# Full-stack request trace lab — 2026-11-24

## Delivered
- Homepage-only opt-in request lab with editable Unicode title, named local scenarios, JSON request/body previews, Vue → Spring service → Java-in-service → Vue topology, request/response direction, stage inspector, local trace ID and response code/body.
- 201 normal result echoes the submitted title. Blank/whitespace title follows Vue → Spring → Vue, displays400 and marks Java skipped. 422 simulation follows all stages and returns an illustrative domain rejection.
- Current request body and returned local response are reflected in example code via textContent. Stage inspection, form edits, send, reset, pagehide and hidden-tab cancellation invalidate stale timer sequences.
- Explicit `interactiveRequestLab` prop defaults off; only homepage enables. Orbit remains read-only full-stack walkthrough; Shelf/Form remain frontend flows.
- Inline SVG/tech logos and scoped responsive CSS; no new dependency, backend, browser request, persistent write or Three.js dependency added to the block.

## Browser evidence
- Desktop dark screenshot: `.trellis/workspace/mrjason/previews/request-lab-desktop.png`. Light screenshot: `request-lab-light.png`.
- Mobile screenshots: `request-lab-390.png`, `request-lab-320.png`, `request-lab-mobile.png`; document widths390/390 and320/320. Request editor and vertical trace remain on-screen without horizontal overflow.
- Normal POST result runs serially through all four states, returns201 and echoes Unicode/custom title. A `<script>` string remains inert and appears as text only; no `window.pwn` side effect.
- Empty title returns400 after Spring with Java `visited=false` and `state=skipped`; UI explicitly reports Java business logic was not called. 422 visits Java and returns the simulated `IDEA_REJECTED` response. Return-stage code tracks both responses.
- Enter submits from the input. Request editing before submit updates payload and Vue/Spring/Java stage snippets. A 300ms in-flight stage selection cancels; after950ms no stale advancement occurs, selected Java stage remains, cancellation code/status is visible.
- Reduced motion completes the whole route instantly with static pixels (diff0 across300ms). No JavaScript keeps the request lab hidden and all four SSR stage descriptions/code visible. Page requests remain unchanged by send; source has no fetch/XHR/beacon.
- Desktop and mobile dark/light WCAG A/AA axe scans each report0 violations. Empty/valid/error details remain readable. All three project detail pages retain four nodes and previous detail walk-through (no request lab); only home opts in.
- No browser errors observed.

## Checks / builds
Implementer and reviewer both passed lint26, Astro check64 with0 diagnostics, and tests4/4. Sequential `/preview-blog` and root builds pass:12 HTML pages,3 Pagefind articles,19 palette entries per page,7 resources,3 project details,5 logos,3 project previews. Every internal href/src/command URL/hash resolves at each base; all detail pages keep read-only walkthrough semantics. Recursive script graphs on all11 non-home routes exclude the 3D scene. Root `dist` restored without repository-prefix or content-cache residue. Three scene is 578,614 bytes /147,752 gzip; Vite's>500KB advisory remains visible; request-lab work adds no new dependency.

Final preview restarted after builds: PID18940 at http://127.0.0.1:4321/. Fresh normal trace returns201; submitted title appears in the response, no page errors. Preview remains available; task active for feedback. Artifacts: `request-lab-desktop.png`, `request-lab-light.png`, `request-lab-390.png`, `request-lab-320.png`.
