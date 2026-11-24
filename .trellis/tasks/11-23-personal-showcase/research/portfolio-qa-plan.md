# Portfolio expansion QA (sequence 1–4)

## Project gallery
- Three concept examples are explicitly labeled; no fake live/source destinations. Preview dialog shows corresponding local image, purpose and tech tags. Keyboard/Escape/backdrop/focus restoration and phone sizing work.
- Project config supplies gallery, scene choices and palette consistently. External demo/source links only render if present; internal project anchors/local images resolve under repository BASE_PATH.

## Scene projection
- Select each project near the monitor, and via gallery's explicit project-to-workstation action. The actual screenshot appears on monitor and project title remains accessible in HTML. Return via tech card or technology mode control.
- Select before scene module finishes and during screenshot delay; latest mode/ID wins. Stale image completion must not replace current project or technology state.
- Paused/reduced motion: screenshot changes but motion remains paused; robot responds only if already playing. Preserve camera and existing tech badge behavior.
- WebGL unavailable: gallery/large previews and accessible selection remain usable. Context loss/restore preserves latest project/tech mode. Broken image shows intentional fallback and no uncaught error.
- Other routes must not load Three.js; root and repository-prefixed image/script paths work.

## Motion
- At normal motion, below-fold section/cards enter in a short stagger as scrolled into view; background parallax is subtle and bounded.
- No-JS and reduced motion: all content visible, links usable. Keyboard tabbing cannot focus an invisible item. Pause/offscreen scene controls preserve prior behavior.
- Desktop/phone scroll naturally, no overflow; avoid animations in article reading content.

## Palette
- Ctrl+K and Cmd+K open/close; desktop/mobile visible trigger opens; input focus and initial list available. Escape/backdrop/close restore opener focus.
- Type real Chinese article/title/tag/summary query, project name and navigation; case/whitespace tolerant. Unknown query shows empty and reset.
- Arrow keys move selection; Enter activates correct result; IME Enter does not activate while composing. Hidden/filtered item is never selected.
- Project result opens correct home gallery entry, article result correct detail, theme command shares persisted header theme. Contact/palette/preview dialogs cannot stack accidentally.
- Production index excludes draft content. Verify using a temporary marked draft fixture then remove it; retain root build without fixture at end. All result URLs resolve with /preview-blog.
- Axe scan open palette, gallery dialog and homepage in both themes after transitions settle; phone 390px and narrow320px no overflow.

## Quality and delivery
Check/lint, focused behavioral tests where needed, existing tests and production root/subpath builds. Browser runtime errors and request failures checked. Restart owned dev after builds and confirm a fresh actual WebGL render. Save desktop/phone/gallery/palette screenshots and report example-data limitations. Keep task active for iterative content replacement.
