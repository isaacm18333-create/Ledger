---
name: Clerk + Tailwind v4 theming
description: Non-obvious setup needed for @clerk/themes to render correctly under Tailwind v4 in a Vite artifact.
---

When using `@clerk/themes` (e.g. the `shadcn` theme) with Tailwind v4 (`@tailwindcss/vite`) in a Vite artifact:

- In `index.css`, declare the layer order BEFORE importing tailwind, and import the clerk theme css:
  `@layer theme, base, clerk, components, utilities;` as the first line, then the font import, then `@import "tailwindcss";`, then `@import '@clerk/themes/shadcn.css';`.
- In `vite.config.ts` use `tailwindcss({ optimize: false })` — lightningcss optimization strips the clerk layer styles otherwise.
- In the Clerk `appearance` object set `cssLayerName: "clerk"` so Clerk emits into that layer.

**Why:** Without the explicit layer ordering + `optimize:false`, Clerk component styles get purged/reordered and the sign-in/up widgets render unstyled.
**How to apply:** Any Vite + Tailwind v4 app embedding Clerk's prebuilt components.
