---
paths:
  - "src/**"
  - "design.html"
  - "e2e/**"
---

- Take colors, radii and spacing from the semantic tokens in `src/index.css`. No hex values or raw Tailwind palette colors in components. Every change has to work in light and dark.
- Before you write markup with a `role=`, look for the component in `@ui-sdk/react` or `src/components/ui`. The `ui-sdk` and `shadcn` skills say how.
- A new or changed component shows its states on `/design` and has a Testing Library test. `src/design/contrast.test.ts` must keep passing.
- Check the screen on a phone viewport too: Playwright runs desktop and phone.
