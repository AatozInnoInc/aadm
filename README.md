# Adaptive Dark Mode

A browser extension that applies fast, intelligent dark mode to any website.

Most dark mode extensions work by fighting a site's CSS — recomputing styles on every element, hooking mutation observers, and rebuilding stylesheets continuously. This extension works differently. It reads a site's own design system and remaps it, injecting a single stylesheet that the site's components already know how to use.

The result is a dark mode that loads before the first paint, costs almost nothing at runtime, and actually looks like it belongs on the page.

---

## How it works

When you visit a page, the extension runs a three-tier analysis:

**Tier A** reads the site's CSS custom properties from `:root` and remaps their values to the active theme. On modern sites with a proper design system, this alone is often sufficient.

**Tier B** finds CSS variables scattered across component stylesheets that were not declared at root level and extends the remap.

**Tier C** applies heuristic selector rules for any hardcoded color values not covered by the variable passes, using luminance analysis to derive appropriate dark-mode equivalents.

The combined result is shown as a preview. You approve it, and it is cached for all future visits. Repeat visits inject the cached stylesheet at `document_start` — before the page paints — at near-zero cost.

---

## Features

- Fast injection via CSS variable remapping at `document_start`
- Theme variants: Synthwave '84, Classic Dark, and more
- Per-site approval flow with live preview
- Node picker for manual targeting of specific page regions
- Domain blocklist
- Auto-update detection via DOM fingerprinting, with user-controlled approval
- Chrome-first, Firefox support planned

---

## Themes

| Theme | Description |
|---|---|
| Synthwave '84 | Deep purple base, hot pink and cyan accents, optional neon glow |
| Classic Dark | Neutral dark grey surfaces, clean and low-distraction |
| More coming | See the roadmap |

---

## Try a theme now (live preview)

The extension is not built yet, but its mapping can already repaint a real page. The preview reads the page's root CSS variables (Tier A), maps them with the `AutoMapper`, and writes Synthwave '84 colours back in the shape the site uses (hex, `rgb()`, `hsl()`, or bare channels such as `48 33% 97%`).

```bash
npm ci
npm run build:preview
```

Then on any site, open DevTools, go to Console, paste the contents of `dist-preview/aadm-preview.js` and press Enter. Chrome asks you to type `allow pasting` the first time. The console shows what was repainted and why the rest was skipped.

- Run the same script again, or `aadmPreview.off()`, to take the theme off.
- `aadmPreview.run({ includeMedium: false })` repaints name matches only, leaving luminance guesses alone.
- `copy(aadmPreview.specimen())` copies the page's variables as JSON, for adding the site to the verifier corpus.

`dist-preview/bookmarklet.txt` holds the same script as a bookmark URL. Some sites' security policy blocks bookmarklets; the console route always works.

The preview covers Tier A only: variables declared on elements below the root, and hardcoded colours, keep the site's colours.

---

## Installation

Chrome Web Store listing coming at v1 release. For local development, see [CONTRIBUTING.md](./CONTRIBUTING.md).

---

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [Roadmap](./docs/ROADMAP.md)
- [Contributing](./CONTRIBUTING.md)
- [Handoff](./HANDOFF.md)

---

## License

MIT
