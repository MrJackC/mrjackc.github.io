# Expressive robot, actions and holograms — 2026-11-24

## Delivered
- Articulated head/eyes/shoulders/hands preserve workstation composition; bounded pointer attention, blink/wink, idle sleep and interaction wake.
- Native compact controls for wave, high-five, spin, charge; finite scene-clock actions with replacement, representative stopped poses, resume and cancellation on explicit content selection.
- Hand-held local technology logo, projection cone/rings/scan, synchronized monitor/HTML. Charge reuses particles/two rings plus a single expanding release ring.
- All motion remains inside existing RAF/lifecycle; shared resources disposed, decorations excluded from picking, no dependency/server added.

## Browser evidence
- All four paused poses captured and visually distinct. Each pair of canvas screenshots after settling had0 changed pixels and equal frame counts (16/16,17/17,18/18,19/19); playing remained false.
- Finite completion observed for all four actions. Wave -> spin -> high-five replacement ended with command high-five, sequence7, phase complete, pose idle; latest action retained.
- Paused charge -> Vue selection now yields phase cancelled, pose idle, projection Vue, zero pressed action buttons, playing false; settled screenshot diff0. This also works before lazy init and without WebGL.
- All five technologies selected through HTML show matching rendered tech/projection. Actual mouse raycasts at five badge coordinates also select all five matching technologies. Robot click triggers wave while paused; project monitor click opens the matching preview.120px camera drag does not pick/open a modal.
- Project mode clears projection and loads its monitor image. Pending charge after context loss restores with latest project and paused pose, frame count stays3834/3834; completed action remains complete after a second loss/restore.
- Offscreen scene frame stays3883/3883; unfinished spin resumes running and completes on return. Sleep screenshot shows closed eyes/tilted head, pointer wake restores face and hologram.
- Desktop dark/light and390px mobile WCAG A/AA scans report0 violations. Phone reduced motion starts paused; touch and keyboard Enter select static actions without playback.390px and320px document width equals viewport. Native touch across model scrolls478->623 with no pick.
- Blocked WebGL retains useful selection/action feedback. Delayed scene import respects latest command cancellation and Vue selection, remains paused, and renders Vue hologram. No browser page errors observed.

## Findings fixed
1. A host `data-robot-mood` state attribute collided with the text-label selector, causing textContent to remove the canvas even though renderer state said ready. Distinct `data-robot-mood-label` fixes the owning selector; verified real canvas and screenshots afterward.
2. Charge initially lacked the release pulse; a tracked reusable expanding ring now finishes the sequence. Wave/high-five include a brief wink.
3. Paused actions could indefinitely conceal a newly requested tech hologram. Explicit selection now cancels the old command and restores the requested display while preserving motion preference.

## Artifacts
Screenshots: `.trellis/workspace/mrjason/previews/robot/` (`desktop-final.png`, `desktop-light.png`, `mobile-actions.png`, four `*-paused.png`, `hologram-java.png`, `hologram-vue.png`, `sleeping.png`, `attention.png`, `charge-desktop.png`). Selected raw state/pixel checks: `qa-results.json`.

## Final quality and preview
Independent review passed with no outstanding correctness findings: Astro check64 files zero diagnostics, lint26 files clean, tests4/4. Sequential `/preview-blog` and root builds both pass:12 pages,3 indexed articles,19 palette entries/page,7 resources,5 logos,3 project images,4 homepage action controls. Internal URLs/assets/hashes resolve under each base; recursive JavaScript graphs on all11 non-home routes exclude the scene/Three runtime. Normal root dist restored with no prefix/cache residue. Content pipeline unchanged; previous production draft-exclusion evidence remains applicable.

Scene bundle578.614kB /147.752kB gzip; Vite size advisory retained. Home-only lazy loading, capped particles and offscreen freeze keep the new work scoped; software WebGL QA establishes correctness, not a real-device frame-rate benchmark.

Owned preview restarted after all builds: PID28120, http://127.0.0.1:4321/ . Fresh ready scene frames13->24 while waving, canvas remains connected, Vue projection works after paused selection, no page errors or server stderr. Browser QA sessions closed; preview remains running.

Task remains active for iterative personal preview; drag/play mode and site tour remain deferred. No Git repository was initialized, no commits or external publication were attempted.
