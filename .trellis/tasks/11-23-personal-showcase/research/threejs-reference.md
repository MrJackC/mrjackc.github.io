# Three.js hero iteration

User reference: https://threejs-journey.com/#, explicitly wants the right-side 3D model/animation quality. Existing custom projected Canvas sphere felt too static.

Reference inspected in Chrome/Playwright 2026-11-23: landing-page split layout, typography, right-side large canvas with selector controls observed. Reference script `/bundles/public/index.js?cb=aw` did not initialize the scene in automated inspection (canvas remained 300x150; second attempt also had asset loading problems). Do not claim precise model inspection or copy its assets. User intention and supplied reference are sufficient to implement original true 3D.

Current app uses Astro5 static routes, `src/components/OrbitalCore.astro` on homepage only, styles in `src/styles/geek.css`, typed personal config and base-aware helpers. Background local dev process currently serves http://127.0.0.1:4321/. Three.js is not yet installed; use npx --yes pnpm@9.14.4 to install three and matching @types/three. Prefer native Three.js with a lazy client import over introducing React/R3F to this Astro app.

Visual direction: sculpted miniature floating workstation with rounded monitor, keyboard, platform and small robot; real lighting/shadow and strong silhouette; mint/graphite with restrained lilac, consistent with existing design. Programmatic geometry/CanvasTexture permitted and preferred; no raster generation needed for code-native 3D. Make idle animation clearly visible without hover. Browser tests use actual WebGL, including Chrome software fallback launch args when needed (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`). Preserve fallback for real browsers without WebGL. Local GPU fallback in tests is not a product dependency.

No scope change to external publication/CMS connection/personal data. No server required for a WebGL static site. User's explicit library preference overrides the prior avoid-heavy-libraries guideline for this task.
