# Roadmap

---

## v1 — Core Extension

The goal of v1 is a working, fast, well-tested extension that delivers on the core performance promise and covers the primary use case: generating and caching a good dark mode for any website.

**Extension scaffold**
- [ ] MV3 manifest, Vite + TypeScript build, content script + service worker + popup wiring
- [ ] Structured logger service
- [ ] `chrome.storage.local` repository layer

**Domain layer**
- [ ] `ThemeProfile` aggregate with full lifecycle states
- [ ] `MappingProposal` and `VariableMapping` value objects
- [ ] `MappingConfidence` enum with precise semantics
- [ ] `DOMFingerprint` value object and `FingerprintService`
- [ ] Full unit test coverage for domain layer

**Adaptation Engine**
- [ ] `DOMAnalyzer` — Tier A, B, and C passes
- [ ] `VariableMapper` — AutoMapper (name + luminance passes)
- [ ] `VariableMapper` — ManualMapper (click-driven node inspection)
- [ ] `AdaptationSession` orchestrator
- [ ] Unit tests for VariableMapper preservation contract

**Injection**
- [ ] Single stylesheet injection at `document_start` for cached themes
- [ ] Composite proposal preview injection for first-visit analysis
- [ ] Glow layer injection (opt-in per theme)

**Node Picker**
- [ ] Semantic element snap-only selection mode
- [ ] Click-triggered `getComputedStyle` inspection
- [ ] `NodePickerSession` with ambiguity resolution flow

**Popup UI**
- [ ] Theme variant selector (Synthwave '84, Classic Dark)
- [ ] Per-site on/off toggle
- [ ] Domain blocklist management
- [ ] First-visit approval flow with live preview
- [ ] Unresolvable state message

**Themes**
- [ ] Synthwave '84 (with glow layer)
- [ ] Classic Dark

**Release**
- [ ] Chrome Web Store submission

---

## v1.5 — Auto-Update

The goal of v1.5 is closing the loop on site changes: when a site redesigns, the extension detects it and prompts the user to re-approve.

- [ ] `DOMFingerprint` delta detection on each visit
- [ ] `chrome.alarms` daily background re-analysis pass
- [ ] `PendingSuggestion` staging and storage
- [ ] Popup badge notification for pending updates
- [ ] Update approval and snooze flow in popup
- [ ] Stale theme handling — continue serving old theme until user acts

---

## v2 — AI and Marketplace

**AI-assisted theme generation**
- [ ] Backend proxy service (API key never client-side)
- [ ] Theme generation from DOM + stylesheet snapshot
- [ ] Result feeds into standard approval flow — no special path

**Marketplace**
- [ ] Theme upload and versioning
- [ ] CDN delivery
- [ ] Search and install from popup
- [ ] Community ratings

**Lazy element scanning (opt-in)**
- [ ] Background pass to trigger common lazy components (dropdowns, modals, tooltips)
- [ ] Gated behind an explicit user opt-in
- [ ] Performance-monitored — disabled automatically if latency impact is detected

**Additional themes**
- [ ] Neo Dark
- [ ] Solarized Dark
- [ ] High Contrast

---

## Future

Items that have been identified but not yet scoped to a release.

- Firefox support
- Theme import/export between users (outside marketplace)
- Per-element theme overrides — fine-grained control below the node picker level
- Scheduled theme switching (light during day, dark at night)
- Sync across devices via `chrome.storage.sync`
