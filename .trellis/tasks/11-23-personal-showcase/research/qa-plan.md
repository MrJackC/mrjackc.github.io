# Browser acceptance plan

Browser: installed Chrome controlled with Playwright, headless. QA packages installed outside application at `C:/Users/MrJason/AppData/Local/Temp/codex-blog-qa-20261123/node_modules` so application dependency graph remains unchanged.

1. Desktop 1440x1000, light: screenshot complete homepage; assert all visible images have naturalWidth, no horizontal overflow, no uncaught page errors.
2. Open contact from navigation. Assert native dialog visible, website demo QR loaded and labeled; WeChat tab shows honest missing-data state. Escape closes and returns focus. Backdrop closes.
3. Toggle dark mode, reload and confirm theme persists; capture dark homepage.
4. Navigate through blog, open article, verify heading/content, return; search matching article and nonsense query, verify empty-state and reset.
5. Navigate websites/about; verify links resolve and selection state is correct.
6. Mobile 390x844, light: screenshot homepage and article; verify navigation opens/closes, link works, dialog fits viewport, no horizontal overflow.
7. Run axe serious/critical rules on homepage, blog, article and open dialog; inspect evidence before treating every advisory as a blocker.
8. Crawl generated internal href/src targets against local preview. Repeat critical routes with a repository base path build, then restore normal output.

Save screenshots to `.trellis/workspace/mrjason/previews/personal-showcase/`. Record observed failures and verified fixes in task result; avoid adding tests that merely mirror CSS or copy component logic.

## User feedback iteration
The first preview passed navigation/search/modal/mobile workflows and initial build/check, but user wants a more premium geek style. Preserve v1 screenshot references, then review the new dark-first orbital/terminal design:
- New visitor defaults to dark; explicit saved preference remains supported.
- Check both palettes and modal contrast after transitions finish (immediate scans during color interpolation give false positives).
- Canvas/visual effect is decorative and does not steal pointer/keyboard navigation; mobile fits and touch works.
- Reduced-motion preference yields static/minimal effects and all information remains visible.
- No fabricated metrics/terminal command execution, placeholders disguised as working controls, or remote font/image runtime dependencies.
- Existing blog/QR/search behaviors remain functional after styling changes.
