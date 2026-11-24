# Foundation evidence and initial conventions

Upstream Fuwari commit 6d39b0dec41282e7852e23e032998a5789abee28, inspected 2026-11-23.
- Astro 5.13.10, Svelte 5, Tailwind 3, pnpm 9.14.4. Stock layout has tightly coupled Swup DOM hooks; remove integration or maintain contracts when introducing custom shell.
- `src/pages/[...page].astro` paginates root; adapt/move for a separate home.
- `src/content/config.ts` owns post schema, `src/utils/content-utils.ts` supplies sorted draft-filtered posts; reuse these.
- `src/utils/url-utils.ts` handles BASE_URL and post/archive links; all routes/assets must work at GitHub project subpaths.
- Upstream lint script mutates source; use a read-only authored-code check to avoid unrelated reformatting.
- Preserve MIT LICENSE. Existing frontend specs are empty templates: use strict TypeScript, semantic Astro components, native dialog, local assets and typed configuration.
- QR/social/email are unknown; do not fabricate accounts. Labeled website demo QR may use https://example.com pending real config.
- Pages CMS uses `.pages.yml` and supports markdown rich-text plus media upload; map actual content schema, connect later.
- Coordinator supplies local photos under public/media: alpine-lake.jpg, mountain.jpg, forest.jpg, workspace.jpg.
