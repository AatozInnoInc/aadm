# Architecture

This document describes the architectural decisions behind Adaptive Dark Mode, the structure of the extension, and the design contracts that all components must honour.

See `charts/` for visual diagrams of each system described here.

---

## Extension Architecture Overview

The extension is built on Chrome's Manifest V3 platform. MV3 replaces persistent background pages with service workers, which aligns well with this extension's event-driven nature — there is no need for a persistent process, only scheduled alarms and message-passing.

Three distinct execution contexts exist:

**Content Script** runs in the context of every web page. It is responsible for DOM analysis (Tier A/B/C), stylesheet injection, and the node picker session. It communicates with the service worker via `chrome.runtime.sendMessage`.

**Service Worker** handles storage, alarm scheduling, and coordination between popup and content script. It never touches the DOM directly.

**Popup** is the extension's UI surface. It sends commands to the service worker and renders state read from `chrome.storage.local`.

See `charts/extension-architecture.mermaid`.

---

## Performance Contract

Performance is a core user contract. The extension must never meaningfully impact page load time.

The primary mechanism is injection at `document_start`. When a cached, approved `ThemeProfile` exists for a domain, the content script injects the stylesheet before the page begins painting. No analysis runs on repeat visits.

Analysis only runs on first visit or after a fingerprint mismatch is detected. Even then, it runs asynchronously and does not block rendering. Concrete timing budgets for each tier will be established during testing and load-profiling. Tier C heuristics are bounded by design — they target only semantic elements and do not scale with overall page size.

These two rules encode the contract:

1. A cached theme visit must add no perceptible latency to page load.
2. A first-visit analysis run must not block the main thread.

---

## Injection Pipeline

The pipeline runs tiers in sequence and short-circuits as soon as the result is sufficient. A result is considered sufficient when the `VariableMapper`'s confident set covers all required `AadmVariableRole` values at `High` confidence. On a well-built site that uses standard CSS custom property names throughout, Tier A alone may be sufficient and no further analysis runs.

**Tier A — CSS Variable Remapping**

Reads all CSS custom properties from `:root` via `getComputedStyle(document.documentElement)`. This gives the browser's already-resolved values without requiring stylesheet parsing. The `VariableMapper` runs against this set and produces override rules for matched variables. If the result is sufficient, the pipeline stops here.

**Tier B — Partial Variable Remapping**

Runs only if Tier A left gaps. Iterates `document.styleSheets` to find CSS variable declarations that appear in component styles outside of `:root`. If the combined A+B result is sufficient, the pipeline stops here.

**Tier C — Heuristic Selector Rules**

Runs only if gaps remain after Tier A and B. Applies luminance-based remapping to a fixed set of semantic elements: `body`, `main`, `article`, `section`, `header`, `nav`, `aside`, `footer`, and `[role="main"]`. It does not traverse arbitrary elements.

The proposal from whichever tiers ran is applied as a preview stylesheet. The user approves or adjusts. On approval, the stylesheet is cached as the active `ThemeProfile` and the mappings are contributed to the `SharedMappingLibrary`.

See `charts/injection-pipeline.mermaid`.

---

## VariableMapper

The `VariableMapper` translates a site's CSS variable names and values into the extension's internal `AadmVariableRole` taxonomy. It operates in two layers.

**AutoMapper** runs two passes:

Pass 1 checks the variable name against a maintained alias dictionary. A match here carries `MappingConfidence.High` — it is deterministic.

Pass 2 applies to variables that did not match by name. It reads the resolved color value and runs luminance and saturation analysis to classify the variable into a role. A clear single-candidate result carries `MappingConfidence.Medium`.

Variables that cannot be resolved by either pass are placed in the `ambiguous` set of the `MappingProposal`.

**ManualMapper** resolves ambiguous variables through the node picker. When the user clicks an element, `getComputedStyle` is read for that element and the extension infers which CSS property the ambiguous variable controls from context. This carries `MappingConfidence.Inferred`. If inference still cannot resolve it, the user is offered a minimal swatch control to assign the role explicitly, resulting in `MappingConfidence.Manual`.

See `charts/variable-mapper.mermaid`.

### Testing Contract for VariableMapper

The `VariableMapper` must satisfy a data preservation contract: a mapping produced from a site's CSS must be round-trippable. Applying the mapping and inverting it must recover the original hue and saturation within an acceptable tolerance. Tests must verify:

- Known aliases resolve to the correct `AadmVariableRole`
- Luminance classification produces the correct role for given color values
- Variables that cannot be resolved are placed in `ambiguous`, never silently dropped or incorrectly mapped
- No site variable appears in both `confident` and `ambiguous`
- Approved mappings are correctly contributed to the `SharedMappingLibrary`
- `SharedMappingLibrary` lookups correctly accelerate mapping confidence on subsequent sites with matching variable patterns

---

## Theme Contract

All themes publish the following `--aadm-*` CSS custom properties. These are the extension's internal theming primitives.

```
Surfaces:   --aadm-bg-base, --aadm-bg-elevated, --aadm-bg-sunken, --aadm-bg-overlay
Text:       --aadm-text-primary, --aadm-text-secondary, --aadm-text-accent, --aadm-text-inverse
Borders:    --aadm-border-subtle, --aadm-border-default
Accents:    --aadm-accent-primary, --aadm-accent-glow
Semantic:   --aadm-success, --aadm-warning, --aadm-error
```

The injection engine maps a site's own variables to these roles, then substitutes the active theme's values. The site's component tree re-themes itself through its own variable references.

Themes may opt into a glow layer by setting `glowEnabled: true`. This injects one additional rule block scoped to `a`, `button`, and `[data-aadm-accent]` elements, driven solely by `--aadm-accent-glow`. No other visual effects system exists.

---

## DOMFingerprint

A `DOMFingerprint` is a hash derived from:

- The names of CSS custom properties declared at `:root`
- The top N selector strings from the page's linked stylesheets
- A snapshot of semantic element counts

It is computed on first visit and stored alongside the `ThemeProfile`. On each subsequent visit, the fingerprint is recomputed and compared. A delta above a defined threshold marks the theme as `Stale` and schedules re-analysis.

The threshold value is to be calibrated during testing. It must be sensitive enough to catch meaningful redesigns but tolerant of minor stylesheet additions that do not affect the theme.

---

## Storage

All storage access goes through repository classes. No component calls `chrome.storage` directly.

Repositories follow the standard repository pattern: they expose typed read and write operations and abstract the storage implementation entirely. This makes the domain layer testable without a browser environment.

---

## SharedMappingLibrary

`ThemeProfile` records remain per-site — they store site-specific resolved color values and the DOM fingerprint for that site. But approved mappings feed a shared resource: the `SharedMappingLibrary`.

The `SharedMappingLibrary` is a growing dictionary of CSS variable name patterns and their proven `AadmVariableRole` assignments, accumulated across every approved theme. When the `AutoMapper` encounters a new site, it queries the library first. A pattern match from a prior approved mapping carries `MappingConfidence.High` — equivalent to a built-in alias match.

This means that framework-based sites benefit immediately from prior work. A Vue site approved on one domain contributes its variable patterns to the library. The next Vue site the user visits sees those patterns and the `AutoMapper` resolves them at `High` confidence, often making Tier A sufficient without further analysis.

The library is stored in `chrome.storage.local` alongside `ThemeProfile` records and is managed through its own repository class.

---

## Agent Handoff Workflow

This project uses a structured multi-agent workflow. Each agent operates from `HANDOFF.md` as its authoritative starting point.

The rules are:

1. Read `HANDOFF.md` fully before writing any code.
2. Complete the assigned work described in the current "Prompt for next agent" section.
3. Update `HANDOFF.md` to reflect what was built, any decisions made, and any TODOs that emerged.
4. Append a new "Prompt for next agent" section describing the next unit of work.
5. Sign off the completed section with a timestamp.

No agent skips step 3. The handoff document is the memory of the project across sessions. An agent that completes work without updating it breaks the chain for every agent that follows.

See `HANDOFF.md` for the current prompt, prior sign-offs, and the model selection guidance that governs which model to use for each task type.
