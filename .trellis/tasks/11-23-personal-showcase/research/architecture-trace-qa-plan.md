# Request-trace lab acceptance

- Visually inspect homepage section at desktop/light/mobile; must read as an interactive API trace rather than a static four-card line. Keep original section title and engineering clarity.
- Enter a custom Unicode idea title; request inspector renders it as data, not HTML. Normal local simulation visibly visits Vue → Spring → Java → Vue, traverses request/response direction and returns a representative 201 JSON response with the submitted title.
- Empty/whitespace title returns 400 at Spring; Java stage is not visited. Simulated Java business rejection reaches Java, returns 422 and a truthful explanation.
- Select each node while idle and while running; node description/code/telemetry should match. Start another run, reset and edit scenario during an existing trace; old run/timers never overwrite latest state. Rapid clicks never overlap.
- Keyboard: labels, Enter submit, stage buttons, reset, focus visibility, status not announcing every animation frame. Touch controls and route usable at390px/320px with no overflow.
- Reduced motion: default no travel or continuously changing pixels; state visits appear instantaneously and route still understandable. No-JS displays usable source content/instructions and architecture details.
- Run in dark/light, verify contrast/axe; screen-reader landmark/labels and response output accessible. No `fetch` occurs and there are no fake timing metrics/deployed backend claims.
- Existing Shelf/Form architecture detail pages retain their frontend-only stages and behavior. Production static root and `/preview-blog` links/assets correct; Three.js remains absent from non-home dependency graphs.
