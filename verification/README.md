# Verification

This folder holds the corpus and baseline for AADM's verifier. The verifier runs the real AutoMapper on recorded design-system variables, compares each result with a human-approved label at named checkpoints, and reduces every disagreement to a content-free fingerprint so that one bug shows up as one cluster.

The code lives in `src/verification`:

- `core/` is the reusable verifier. It knows specimens, observations, divergences, fingerprints, clusters and baselines, and nothing about AADM. An ESLint rule stops it from importing AADM code.
- `aadm/` is the adapter. It runs AADM's domain code and translates the results into the verifier's terms.

## Checkpoints

| Checkpoint | What it observes | Fingerprint shape |
|---|---|---|
| C1 | Resolved by the SharedMappingLibrary | `C1\|expected=…\|actual=…` |
| C2 | Resolved by an alias rule | `C2\|expected=…\|actual=…` |
| C3 | Resolved by the luminance classifier with one guess | `C3\|expected=…\|actual=…` |
| C3 guess check | Left ambiguous with guesses that leave out the expected role | `C3-guesses\|expected=…\|guesses=…` |
| C4 | Left ambiguous for the ManualMapper | `C4\|expected=…\|actual=ambiguous` |
| C5 | Tier A stop decision disagrees with the High-only rule in ARCHITECTURE.md | `C5\|expected=…\|actual=…` |
| C6 | Synthwave '84 pairs below their contrast target, and text painted so it cannot be read | `C6-contrast\|…`, `C6-unreadable\|…` |

A label of `none` means the variable should map to no AADM role, so leaving it ambiguous counts as a match.

## Corpus

`corpus/seed-v2.json` holds 98 specimens: the same 49 root variables of GitHub Primer, shadcn (neutral theme) and Material 3, in their light and dark themes. Noah approved the labels on 2026-12-14. Sources: primer/primitives at e484b61, shadcn-ui/ui at c666d3c (apps/v4/registry/themes.ts) and material-components/material-web at cb209f3 (Material 3 tokens 34.0.21).

## Baseline and gate

`baseline.json` is the accepted set of clusters. It was first recorded at commit 889b9a9, where 58 of 98 specimens match and 3 of 16 pass the guess check. `report.md` is the same run as a readable report.

`npm test` runs the gate in `src/verification/aadm/SeedCorpusGate.test.ts`:

- It fails when a cluster is new or larger than the baseline, or when the match rate or the guess check falls.
- It passes when results improve, and prints which clusters shrank.

After a fix that shrinks a cluster, run `npm run verify:baseline` and commit the rewritten `baseline.json` and `report.md` in the same pull request, so the improvement cannot quietly come back. A baseline that grows is an accepted regression, so the pull request has to say why.

Some clusters are known today and stay in the baseline until they are fixed one at a time, for example the alias rules that match `on` inside `container`, the colour parser's lack of `oklch()`, and the classifier checking saturation before lightness. The C5 check agrees with the code on every corpus site today, because no site covers every required role. Its unit tests show it flags the code's Medium-confidence stop as soon as a site does.
