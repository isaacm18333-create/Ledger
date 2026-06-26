---
name: react-three-fiber WebGL fallback
description: Any react-three-fiber/three.js <Canvas> needs a WebGL guard + error boundary or it crashes the page where WebGL is unavailable.
---

When embedding a `@react-three/fiber` `<Canvas>` (three.js), guard it:
- Pre-check WebGL support (`canvas.getContext('webgl')`) and render a non-3D fallback when absent — do NOT mount the Canvas.
- Wrap the Canvas in a React error boundary as a backstop.

**Why:** In environments without a GPU/WebGL (headless Playwright test browser, some locked-down or older user browsers), three throws `THREE.WebGLRenderer: Error creating WebGL context`. In Vite dev this error is caught by the runtime-error overlay and blocks the entire page; in prod it breaks the feature. The e2e testing browser is headless and has NO WebGL, so any unguarded Canvas will fail tests.
**How to apply:** Every time you add a 3D/Canvas view. Keep a 2D fallback (e.g. a legend/table) so the data is still usable without WebGL.
