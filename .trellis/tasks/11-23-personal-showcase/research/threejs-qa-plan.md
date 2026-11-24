# WebGL hero acceptance

- Inspect actual rendered desktop/mobile model, lighting and silhouette; user must notice idle movement in a few seconds.
- Capture model screenshots in at least two orientations; drag changes view and reset restores composed framing.
- Pause freezes visible animation; play resumes. The rest of the page remains operable.
- Use same-page frame capture after fresh navigation (HMR can invalidate lifecycle); default reduced-motion is static, explicit play can opt in.
- No continuous GPU render when offscreen or document hidden. Validate resumed render without jumps or double loops.
- Test blocked WebGL context at init: local fallback appears, scene controls reflect fallback, no uncaught errors, navigation works.
- Test `WEBGL_lose_context` if available: fallback/context recovery policy works and no crash.
- Mobile 320/390 and tablet768: no horizontal overflow, model does not clip key parts, touch page scrolling remains possible, controls readable and reachable.
- Light and dark theme readability, controls accessibility and keyboard interactions.
- Check production bundle splitting: Three.js/scene only requested for home; blog remains light. No remote model/font/HDR requests.
- Check build/type/lint/regressions, local preview and GitHub project-base import behavior.
- Store before/after screenshots at `.trellis/workspace/mrjason/previews/threejs-hero/`.
- User supplied stack: assert visible accessible Java, Spring, Vue, JavaScript and CSS labels, full-stack positioning, and synchronized scene/HTML labels from typed config. Ensure tech badges do not obscure model or overflow on mobile.
