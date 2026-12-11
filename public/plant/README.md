# Standalone power-station demo

Open `/plant/` through the blog's development or preview server. The homepage's
“电厂大屏” link and `/websites/` both open this page. “返回博客” returns to the
site root. Relative asset and return URLs also support a repository base path.

This is a self-contained snapshot of the legacy static assets in
`D:/VibeCoding/电力系统/plus-ui/public/plant/`, restored on 2026-12-09.
The original electricity-system project, its Vue `/plant` route, authentication,
and its legacy redirect are not modified or needed to build this blog.

The HTML loads the local engine, fixed demonstration data, models, scene, charts,
and app in that order. Only the required assets are included; the other legacy
CSS and atmosphere files belong to an older implementation. Blog-specific changes
add the return link, small-screen footer layout and a WebGL-unavailable message.
There is no backend, login, CDN or live operational data. The displayed snapshot
is a 2 × 660 MW thermal plant, not the virtual-power-plant business dashboard.

The source project's attribution is preserved: the model and visual design were
localized from the publicly published frontend build at
https://homelab.520178.xyz/power-station/gpt-6.2-astra/ .
The bundled Three.js / BufferGeometryUtils license is in `assets/THREE-LICENSE.txt`.

Maintain this snapshot independently. Changes here do not sync back to the
electricity system. Do not replace this entry with its Vue redirect when updating
assets. Run `pnpm build` and `pnpm test:browser tests/browser/plant.spec.ts` after changes.
