# Handoff

This document is the authoritative starting point for any agent or contributor picking up work on Adaptive Dark Mode. It captures all design decisions made during the planning phase, the current domain model, open TODOs, and the expected project structure.

Read this document fully before writing any code.

---

## Project Summary

Adaptive Dark Mode is a Chrome extension (MV3) that applies dark mode to websites by remapping their existing CSS design systems, rather than fighting them. The core performance advantage comes from injecting a single stylesheet at `document_start` that overrides CSS custom properties at `:root` level — the site's own components then re-theme themselves automatically.

The extension is educational in intent as well as functional. The codebase is designed to demonstrate solid DDD, CQRS, repository patterns, command/factory patterns, and thorough test coverage. Quality and clarity of design matter as much as working features.

---

## Locked Decisions

These decisions are final and must not be revisited without explicit instruction.

| Decision | Value |
|---|---|
| Browser target | Chrome-first (MV3). Firefox planned for later. |
| Manifest version | MV3 |
| Build tool | Vite + TypeScript |
| Content script runtime | Vanilla TypeScript. No framework in the critical injection path. |
| Popup UI | Lightweight — no heavy framework. Templated HTML or lit-html. |
| CSS variable prefix | `--aadm-*` for all internal theme variables |
| Theme attribute | `data-aadm-theme` on `:root` |
| Storage | `chrome.storage.local` via repository classes only |
| Background context | Service worker (MV3) |
| Alarm API | `chrome.alarms` for daily fingerprint re-analysis |
| Node picker trigger | Click only. No hover listeners. |
| Node picker snapping | Semantic elements only (`main`, `article`, `section`, `header`, `nav`, `aside`, `footer`, `[role="main"]`) |
| Glow layer | Opt-in per theme. One injected rule block. Driven by `--aadm-accent-glow` only. |
| AI theme generation | TODO — deferred to v2. Backend proxy, API key never client-side. |
| Theme identity | `ThemeId` is an opaque branded string, not an enum. Built-ins use `builtin/` prefix. Marketplace themes use `publisher/theme-slug`. Display name is a separate field on `ThemeDefinition`. |
| Theme display name uniqueness | The user's `ThemeLibrary` must not contain two themes with the same display name. The marketplace owns display name uniqueness. |
| Lazy element scanning | TODO — deferred to v2 as opt-in feature. |
| Cross-browser | Chrome first. Firefox after v1 ships. |
| Marketplace | v2 feature. |

---

## CSS Variable Contract

All themes must define the following `--aadm-*` variables. This is the internal theme contract.

```css
:root[data-aadm-theme="<theme-id>"] {
  /* Surfaces */
  --aadm-bg-base:        /* page/body background */
  --aadm-bg-elevated:    /* cards, modals, sidebars */
  --aadm-bg-sunken:      /* inputs, code blocks, wells */
  --aadm-bg-overlay:     /* tooltips, dropdowns */

  /* Text */
  --aadm-text-primary:   /* body copy */
  --aadm-text-secondary: /* captions, labels, muted */
  --aadm-text-accent:    /* links, highlights */
  --aadm-text-inverse:   /* text on accent backgrounds */

  /* Borders */
  --aadm-border-subtle:  /* dividers, hairlines */
  --aadm-border-default: /* input borders, card edges */

  /* Accents */
  --aadm-accent-primary: /* primary buttons, focus rings */
  --aadm-accent-glow:    /* neon glow color (used only when glowEnabled: true) */

  /* Semantic */
  --aadm-success:
  --aadm-warning:
  --aadm-error:
}
```

### Synthwave '84 — Reference Theme

```css
:root[data-aadm-theme="synthwave"] {
  --aadm-bg-base:        #2a2139;
  --aadm-bg-elevated:    #34294f;
  --aadm-bg-sunken:      #1e1626;
  --aadm-bg-overlay:     #241b2f;

  --aadm-text-primary:   #ffffff;
  --aadm-text-secondary: #848bbd;
  --aadm-text-accent:    #36f9f6;
  --aadm-text-inverse:   #2a2139;

  --aadm-border-subtle:  #3d2f5e;
  --aadm-border-default: #534b7a;

  --aadm-accent-primary: #f92aad;
  --aadm-accent-glow:    #f92aad;

  --aadm-success:        #72f1b8;
  --aadm-warning:        #fede5d;
  --aadm-error:          #fe4450;
}
```

Glow injection (only when `theme.glowEnabled === true`):

```css
a, button, [data-aadm-accent] {
  text-shadow: 0 0 8px var(--aadm-accent-glow), 0 0 20px var(--aadm-accent-glow);
}
:focus-visible {
  box-shadow: 0 0 0 2px var(--aadm-accent-glow);
}
```

---

## Domain Model

### Bounded Contexts

**Theme Management**
- `ThemeProfile` (Aggregate Root) — owns a theme for a specific domain
- `ThemeLibrary` — collection of built-in and user-saved themes

**Adaptation Engine**
- `AdaptationSession` — orchestrates a single run of the Tier A/B/C pipeline for a domain
- `DOMAnalyzer` — implements Tier A, B, and C analysis
- `VariableMapper` — maps site CSS variables to `AadmVariableRole` values
- `SharedMappingLibrary` — cross-site dictionary of approved variable pattern → role mappings
- `NodePickerSession` — manages the click-driven element selection flow
- `FingerprintService` — computes and compares `DOMFingerprint` values

**User Preferences**
- `GlobalSettings` — default theme variant, auto-update enabled/disabled
- `DomainOverrides` — per-domain on/off state, blocklist

**Marketplace (v2)**
- `PublishedTheme`, `ThemeSubmission`, `ThemeRating`

### Key Entities and Value Objects

```typescript
// ThemeProfile — Aggregate Root
{
  domain: DomainName            // scoped to exactly one domain
  themeId: ThemeId              // opaque identifier — built-in or marketplace theme
  cssRuleSet: CSSRuleSet        // the injected stylesheet content
  fingerprint: DOMFingerprint   // hash of site's CSS structure at approval time
  status: ThemeStatus           // Draft | Active | Stale | PendingApproval | Disabled | Unresolvable
  glowEnabled: boolean
  lastValidated: Timestamp
}

// MappingProposal — produced by VariableMapper
{
  domain: DomainName
  confident: VariableMapping[]
  ambiguous: AmbiguousMapping[]
  status: ProposalStatus        // Draft | AwaitingApproval | Resolved | Rejected
}

// VariableMapping — Value Object
{
  siteVariable: CSSVariableName
  aadmRole: AadmVariableRole
  confidence: MappingConfidence // High | Medium | Inferred | Manual
  inferredFrom: InferenceSource // NameMatch | LuminanceAnalysis | NodeInspection | UserGesture
}

// DOMFingerprint — Value Object
// Hash of: top N CSS rule selectors, root-level custom property names, semantic element count
{
  hash: string
  computedAt: Timestamp
}
```

### MappingConfidence — Precise Semantics

| Value | Meaning |
|---|---|
| `High` | Matched by name against the known alias dictionary. Deterministic. |
| `Medium` | Name did not match, but luminance and usage analysis produced a single clear candidate. |
| `Inferred` | Neither name nor luminance resolved it. Role was deduced from NodeInspection — a clicked element revealed which CSS property the variable controls. |
| `Manual` | User explicitly resolved an ambiguous mapping through the UX. Highest trust. |

### Domain Boundary Rule

A `MappingProposal` is scoped to one site. However, approved mappings feed the `SharedMappingLibrary` — a growing dictionary of CSS variable name patterns and their proven `AadmVariableRole` assignments. When the `AutoMapper` encounters a new site, it queries the library first. A pattern match from a prior approved mapping carries `MappingConfidence.High`. Framework-based sites (Vue, React, etc.) that share variable naming conventions benefit immediately from prior work on similar sites.

---

## Injection Pipeline

The pipeline runs tiers in sequence and short-circuits as soon as the result is sufficient. Sufficient means the `VariableMapper`'s confident set covers all required `AadmVariableRole` values at `High` confidence. On a well-structured site, Tier A alone may be sufficient.

1. **Tier A** — Read all CSS custom properties from `:root` via `getComputedStyle(document.documentElement)`. Run through `VariableMapper`. If sufficient, stop and propose.
2. **Tier B** — Only if Tier A left gaps. Scan `document.styleSheets` for CSS variable declarations outside `:root`. If now sufficient, stop and propose.
3. **Tier C** — Only if gaps remain. Apply heuristic selector rules using luminance-based remapping on semantic elements only.
4. Proposal from whichever tiers ran is applied as a preview stylesheet.
5. Approval flow is triggered. User approves or enters node picker for adjustment.
6. On approval, stylesheet is cached as the active `ThemeProfile`. Mappings are contributed to `SharedMappingLibrary`.
7. On subsequent visits, cached stylesheet is injected at `document_start`. No analysis runs.

If all tiers fail, `ThemeProfile` status is set to `Unresolvable`. User is informed clearly. No broken UI, no silent failure.

---

## Auto-Update Mechanism

A `chrome.alarms` alarm fires daily. The service worker:

1. Loads all active `ThemeProfile` records — this operation must complete within 250ms. If it exceeds this threshold, log a warning and abort the cycle. This constraint is non-negotiable given the core performance contract.
2. For each domain, computes the current `DOMFingerprint`
3. Compares against the stored fingerprint
4. If the delta exceeds threshold, re-runs the pipeline (short-circuiting at the earliest sufficient tier) and stages a `PendingSuggestion`
5. Sets a badge on the popup icon to notify the user
6. User opens popup, sees the update notice, and approves or snoozes

---

## Open TODOs

- [ ] (NOT FOR AGENT TO DO) Create an icon for this extension
- [ ] Integrate this icon with the extension, verifying that importing the extension shows the icon in the Web Browser
- [ ] AI-assisted theme generation (v2) — backend proxy design TBD
- [ ] Lazy element scanning (v2) — opt-in, performance-gated
- [ ] Firefox support — post v1
- [ ] Marketplace (v2) — upload, versioning, ratings
- [ ] Approval flow UX — detail design not yet complete
- [ ] Full theme variant set — only Synthwave '84 is fully specced
- [ ] `DOMFingerprint` delta threshold — value to be determined during testing
- [ ] Snooze duration for dismissed updates — UX decision pending

---

## Expected Project Structure

```
/
├── src/
│   ├── background/         # Service worker
│   ├── content/            # Content script — injection pipeline
│   ├── popup/              # Popup UI
│   ├── domain/             # Domain model — entities, value objects, repositories
│   │   ├── theme/
│   │   ├── adaptation/
│   │   └── preferences/
│   ├── infrastructure/     # Storage repositories, alarm service, logger
│   └── shared/             # Shared types, utilities
├── themes/                 # Built-in theme definitions (CSS)
├── charts/                 # Mermaid architecture diagrams
├── docs/
│   ├── ARCHITECTURE.md
│   └── ROADMAP.md
├── tests/
├── HANDOFF.md
├── README.md
└── CONTRIBUTING.md
```

---

## Model Selection Guide

Different tasks call for different models. Using a high-reasoning model for mechanical work wastes budget and time. Using a fast model for architecture decisions produces poor results. Follow this table.

| Model | Role | Typical tasks |
|---|---|---|
| `claude-opus-4-8` MAX | Design + review | Architecture decisions, DDD modeling, domain layer design, reviewing any proposal that touches bounded contexts or the injection pipeline contract before proceeding |
| `claude-sonnet-4-6` MAX | Implementation | Feature coding, test writing, injection pipeline, content script, popup UI, any coding task that does not involve architectural decisions |
| `claude-haiku-4-5` | Mechanical work | Refactoring, renaming, documentation edits, boilerplate scaffolding, implementing changes from code review |

**Rules:**
- All agents read `HANDOFF.md` and `docs/ARCHITECTURE.md` fully before writing any code
- All handoffs must update `HANDOFF.md` and write the next agent's prompt with a sign-off timestamp
- Any change touching the domain model, bounded contexts, or the injection pipeline contract requires `claude-opus-4-7` review before proceeding
- Anthropic models only — no mixing of external model vendors in this workflow

---

## Agent Handoff Workflow

This is the operating contract for every agent working on this project. It is not optional.

**The rule:**

1. Read `HANDOFF.md` fully before writing any code.
2. Complete the work described in the current "Prompt for next agent" section below.
3. Update this document: record what was built, any decisions made, and any new TODOs that emerged.
4. Append a new "Prompt for next agent" section at the bottom.
5. Sign off the completed section with a timestamp.

No agent skips step 3. This document is the memory of the project across sessions. An agent that completes work without updating it breaks the chain for every agent that follows.

This workflow is also documented in `docs/ARCHITECTURE.md`.

---

## Completed: Project scaffold and domain layer foundation

**Signed off:** 2026-05-09

### What was built

**Scaffold (Gate 1)**
- `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `.prettierrc`
- Vite 6, TypeScript 5, Vitest 3 (happy-dom), ESLint 9 + typescript-eslint strict, Prettier
- Note: Vite 6 and ESLint 9 are pinned (not `latest`) because the host machine runs Node 20.18.0, which is below the engine requirement of Vite 8 and ESLint 10. Unpin when Node is upgraded.

**MV3 manifest and entry point wiring (Gate 4)**
- `public/manifest.json` — full MV3 with `storage`, `alarms`, `activeTab` permissions and `<all_urls>` host permissions
- `public/popup.html` — static popup shell faithful to the provided mockup (`docs/popup_ui_mockup.html`); both states (`data-state="active"` and `data-state="no-theme"`) present; all interactive elements have IDs for `popup.js` to bind
- `src/background/index.ts`, `src/content/index.ts`, `src/popup/index.ts` — skeleton entry points
- TODO: Tabler Icons currently loaded from CDN in `popup.html`. Bundle locally before release.
- TODO: `content.js` is built as an ES module. If shared chunks are introduced, revisit the content script bundling strategy (IIFE or `web_accessible_resources`) in the injection pipeline gate.

**Domain layer — shared primitives**
- `src/shared/primitives.ts` — branded types `DomainName`, `CSSVariableName`, `Timestamp` with factory functions. All string factory functions accept `string | null | undefined` and check `value == null` explicitly before checking empty, per the null-guarding rule.

**Domain layer — theme bounded context**
- `ThemeId` (open branded string, replaces the original `ThemeVariant` enum — see locked decisions)
- `ThemeStatus`, `ThemeDefinition`, `ThemeVariables`, `CSSRuleSet`
- `ThemeProfile` — aggregate root modelled as a discriminated union; TypeScript enforces which fields are valid in each lifecycle state. All state transitions are factory functions (`createDraftThemeProfile`, `activateThemeProfile`, etc.)
- `ThemeLibrary` — immutable class; `add()` enforces display name uniqueness at install time; `createWithBuiltins()` seeds Synthwave '84 from the spec. ClassicDark is not yet seeded (open TODO).

**Domain layer — adaptation bounded context**
- `AadmVariableRole`, `MappingConfidence`, `InferenceSource`, `ProposalStatus`
- `VariableMapping`, `AmbiguousMapping`, `DOMFingerprint` (value objects)
- `MappingProposal` — invariant enforced at construction: no variable appears in both confident and ambiguous sets
- `ISharedMappingLibrary` — minimal read interface consumed by `AutoMapper`
- `AutoMapper` — Pass 1a (SharedMappingLibrary) → Pass 1b (AliasDictionary) → Pass 2 (LuminanceClassifier). `isSufficientForInjection()` checks all `REQUIRED_ROLES` are covered.
- `AliasDictionary` — 60+ priority-ordered rules covering shadcn/ui, GitHub Primer, Material Design, Bootstrap
- `ColorParser` — parses hex, rgb, rgba, hsl, hsla; returns null for var() references and non-color values
- `LuminanceClassifier` — RGB → HSL zone-based classification; (UNTESTED) suppoed to reliably identifies semantic/accent colors; intentionally conservative for neutral surfaces
- `ManualMapper` — CSS-property intersection narrows ambiguous candidates to single role (Inferred) or falls through to explicit user assignment (Manual); element-tag override for form inputs
- `NodeInspectionContext` — value object carrying CSS property and element tag from content script
- `SharedMappingLibrary` — immutable entity; `contribute()` adds approved mappings; `fromEntries()` for repository round-trip
- `ISharedMappingLibraryRepository` — domain interface for persistence (infrastructure implementation is the next slice)

### Decisions made

| Decision | Detail |
|---|---|
| `ThemeVariant` enum removed | Replaced by open `ThemeId` branded string. Closed enum was incompatible with marketplace theme imports. See locked decisions above. |
| `ThemeProfile` discriminated union | TypeScript enforces field availability per lifecycle state. Avoids optional fields and runtime guards. |
| `DisabledThemeProfile` carries stylesheet | Disabled is only reachable from Active/Stale/PendingApproval, so the prior stylesheet is always present. Re-enabling is instant. |
| `BorderSubtle` not reachable via luminance alone | Luminance classifier returns two border candidates for any border-like color. `BorderSubtle` can only be assigned via alias dictionary or ManualMapper. This is correct — hairlines are not distinguishable from standard borders by colour value without structural context. |
| `REQUIRED_ROLES` excludes `AccentGlow` | Glow is opt-in per theme; it is not required for the pipeline to be considered sufficient. |

---

## Completed: Verifier Phase 1 slice

This slice sits beside the agent workflow. It does not change the domain layer or the prompt for the next agent below.

### What was built

- `src/verification/core`: a reusable verifier with no AADM imports (enforced by an ESLint `no-restricted-imports` rule). It holds specimens, observations, comparators, divergence fingerprints, clusters, the baseline gate and a report.
- `src/verification/aadm`: the adapter. It runs the real `AutoMapper` on each corpus site and reports checkpoints C1 (library), C2 (alias), C3 (luminance), C4 (ambiguous, with the guess check), C5 (Tier A stop decision against the High-only rule) and C6 (Synthwave '84 contrast, and text painted so it cannot be read).
- `verification/corpus/seed-v2.json`: 98 specimens from GitHub Primer, shadcn and Material 3, light and dark, with labels approved by Noah on 2026-12-14.
- `verification/baseline.json` and `verification/report.md`: the accepted clusters at 889b9a9. 58 of 98 specimens match, 3 of 16 pass the guess check, 33 clusters in all.
- `SeedCorpusGate.test.ts` runs in `npm test` and fails when a cluster is new or larger, or when a pass count falls. `npm run verify:baseline` records an improvement.
- `fast-check` as a dev dependency, used for property tests in the verifier core.
- `.github/workflows/ci.yml`: typecheck, lint of `src/verification` and tests on every pull request. The rest of `src` had 41 lint errors before this slice, so it is not linted in CI yet.

### Decisions made

| Decision | Detail |
|---|---|
| Divergence fingerprint | Named so to keep it apart from `DOMFingerprint`. It holds only the checkpoint and roles, never a site, variable or value. |
| C1 is found by asking the library | Library and alias hits both record `InferenceSource.NameMatch`, so the adapter asks the library whether it knows the name. No domain code changed. |
| Sufficiency follows the docs | C5 expects High confidence only. `isSufficientForInjection` still accepts Medium, which the C5 unit tests show. No corpus site covers every required role yet, so the baseline holds no C5 cluster. |
| Mapping bugs stay in the baseline | The alias, parser and classifier problems the corpus found are recorded as clusters, to be fixed one cluster per pull request. |

### Verification work queue

Open clusters are listed largest first in `verification/report.md`. An agent picking one up should reproduce it with the sample specimen, fix it, add a regression test, run `npm run verify:baseline`, and show in the pull request that the target cluster shrank and no other cluster grew.

**Signed off:** 2026-12-15 (verifier Phase 1 slice)

---

## Completed: Live theme preview

This slice sits beside the agent workflow. It does not change the domain layer or the prompt for the next agent below.

### What was built

- `src/preview`: a DevTools-pasteable script (`npm run build:preview` writes `dist-preview/aadm-preview.js` and `bookmarklet.txt`) that runs the first-visit path on a live page without storage or approval: Tier A read, `AutoMapper`, a `ThemeOverridePlan`, and a constructed stylesheet with `!important` overrides on `:root`.
- `ColorFormat`: detects how a site writes a colour (hex, `rgb()`, `hsl()`, bare HSL channels, bare RGB channels, `oklch()` and similar) and writes the theme colour back in that shape, alpha kept. This is the preservation contract named in the roadmap. A fast-check property test round-trips every shape.
- `RootVariableReader`: names from the computed style plus every readable rule whose selector matches the root (so `.dark` and `[data-theme]` count), values from the computed style.
- `ThemeOverridePlan`: every site variable lands in `overrides` or in `skipped` with a reason (no role, low confidence, not a colour, theme has no colour).

### Decisions made

| Decision | Detail |
|---|---|
| Normalise before mapping | Values are rewritten into hex or legacy comma syntax before `AutoMapper` sees them, because `ColorParser` reads neither `rgb(1 2 3)` nor bare channels. `ColorParser` itself is unchanged; this gap could become a verifier cluster. |
| Constructed stylesheet | `adoptedStyleSheets` is not blocked by a page's `style-src` policy the way an inline `<style>` can be. Falls back to root inline style. |
| Console output, no Logger | The console is this tool's only interface, and no `Logger` service exists yet. |
| Medium included by default | Luminance guesses are repainted unless `includeMedium: false`, so a user sees the whole proposal. |
| Not the content script | The real pipeline (storage, Tiers B and C, approval) stays with the next agent; this script reuses only the domain layer. |

**Signed off:** 2026-12-15 (live theme preview)

---

## Prompt for Next Agent

**Assigned work:** Infrastructure layer and injection pipeline.

The domain layer is complete and fully tested. The next slice wires the domain layer to browser APIs and implements the actual injection pipeline in the content script.

Read `HANDOFF.md` and `docs/ARCHITECTURE.md` fully before writing any code. Pay particular attention to the Performance Contract section — the injection path must never block the main thread.

Specific tasks in order:

1. Implement the infrastructure layer:
   - `ThemeProfileRepository` — `chrome.storage.local` read/write for `ThemeProfile` records, keyed by `DomainName`
   - `SharedMappingLibraryRepository` — `chrome.storage.local` read/write for `SharedMappingLibrary`, implementing `ISharedMappingLibraryRepository`
   - `Logger` service — structured logging throughout; no direct `console.log` calls anywhere else in the codebase
   - Unit-test repositories using a mocked `chrome.storage` (do not use a real browser environment for these tests)

2. Implement the injection pipeline in `src/content/index.ts`:
   - On `document_start`: check storage for a cached `ThemeProfile` for the current domain. If Active and fingerprint is valid, inject the `CSSRuleSet` immediately and exit. If active and fingerprint is NOT valid, STILL INJECT THE SHEET. The reason for this is the NEW THEME we generate may be WORSE than the OLD THEME we have, therefore, we want the user to be able to VISUALLY COMPARE IN REAL TIME between the OLD and NEW theme
   - If no cached profile or fingerprint is stale: run the Tier A/B/C pipeline asynchronously (do not block rendering)
   - Tier A: read CSS custom properties from `getComputedStyle(document.documentElement)`, run `AutoMapper`, check `isSufficientForInjection`
   - Tier B: scan `document.styleSheets` for variables outside `:root` if Tier A was insufficient
   - Tier C: apply heuristic selector rules on semantic elements if gaps remain
   - Compose a `MappingProposal` from whichever tiers ran and apply it as a preview stylesheet

3. Implement `FingerprintService` — computes a `DOMFingerprint` from root CSS variable names, top-N selector strings, and semantic element counts

4. Wire message passing between content script and service worker (`src/background/index.ts`) for: proposal report, approval, and rejection commands

5. Do not implement the popup UI, node picker session, or alarm-based auto-update in this slice

When complete, update this document with what was built and any decisions made, then write the prompt for the next agent covering the popup UI and approval flow.

**Signed off:** — (pending)