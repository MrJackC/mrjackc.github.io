# Reference site scroll inspection — 2026-11-24

Target: `https://david-hckh.com/` (read-only browser inspection; HTTP200). Observed layout only as a design reference; do not reuse its authored avatar, scene, brand marks, graphics or prose.

## Observed sequence
- One viewport-filling WebGL canvas covers the viewport (`1440 × 950` at desktop; `390 × 844` on mobile).
- First scene: seated stylized human at a desk with two monitors, shelves and a noticeboard, on a cream canvas.
- A long About scroll span is approximately2375px (2.5 desktop viewports). Navigation remains available while the page's 3D canvas visually spans the scene.
- Scrolling transforms the avatar from a desk scene to a front-facing standing avatar on a circular plinth. Floating annotation cards introduce identity, short summary and skills.
- Later in the pinned sequence the character becomes a cyan scan-line/wireframe hologram on a grid-lit plinth; the identity/skills panels remain alongside the character.
- The 3D narrative releases into a project-card gallery (five cards), then a separate contact scene and footer. The site uses cream/navy/cyan/orange; the user's current brand is graphite/mint/lilac and should remain its own identity.
- Mobile keeps the single 3D scene motif and readable content, with no horizontal overflow at390px.

## Existing personal site evidence
- `src/pages/index.astro` is a standard document-flow page: hero/OrbitalCore, TechDeck, interactive full-stack request lab, ProjectGallery, about bento, article cards, collections teaser, closing note.
- `src/components/OrbitalCore.astro` places the existing original local workstation canvas and controls in the hero. `workstation-scene.ts` already owns a single lifecycle-aware RAF and robot rig, but motion is idle/action-driven rather than scroll-driven.
- Existing reduced-motion, no-WebGL, static root and `/preview-blog` support, local logo/config sources and all secondary routes must remain.
- User previously said the robot and workstation are appealing and wants a personal showcase plus blog; do not infer authorization to replace the site with the reference's actual assets or exact layout/content.

## Recommended adaptation to discuss
Use scroll position as a bounded narrative progress value, not a second continuous animation loop: during one sticky homepage sequence, transition the existing robot/workstation from a material presentation to an original cyan holographic projection while personal identity and confirmed Java/Spring/Vue/JavaScript/CSS details and editable sample projects appear. Keep the ordinary blog/resources content after the scroll story. Reuse the scene's one RAF/lifecycle and reduced-motion path; exact scene length, desktop/mobile choreography and whether the robot stays central are user-facing planning choices to settle before implementation.
