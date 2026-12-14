import { describe, expect, it } from 'vitest';
import { toCSSVariableName } from '../../shared/primitives';
import { AadmVariableRole } from './AadmVariableRole';
import { ManualMapper } from './ManualMapper';
import { InferenceSource } from './InferenceSource';
import { MappingConfidence } from './MappingConfidence';
import type { AmbiguousMapping } from './AmbiguousMapping';
import type { NodeInspectionContext } from './NodeInspectionContext';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function ambiguous(
  name: string,
  candidates: ReadonlyArray<AadmVariableRole>,
): AmbiguousMapping {
  return { siteVariable: toCSSVariableName(name), candidateRoles: candidates };
}

function ctx(cssProperty: string, elementTag = 'div'): NodeInspectionContext {
  return { cssProperty, elementTag };
}

const mapper = new ManualMapper();

// ---------------------------------------------------------------------------
// resolveByInspection — single-intersection → Inferred
// ---------------------------------------------------------------------------

describe('ManualMapper.resolveByInspection: single intersection', () => {
  it('resolves a high-lightness neutral on background-color to BgBase', () => {
    // LuminanceClassifier produces [BgBase, TextPrimary, TextInverse] for a light neutral. (See classifyCandidates)
    // background-color hints: [BgBase, BgElevated, BgSunken, BgOverlay]. (See CSS_PROPERTY_ROLE_HINTS)
    // Intersection: [BgBase] → Inferred. (See resolveByInspection)
    const result = mapper.resolveByInspection(
      ambiguous('--surface', [AadmVariableRole.BgBase, AadmVariableRole.TextPrimary, AadmVariableRole.TextInverse]),
      ctx('background-color'),
    );
    expect(result).not.toBeNull();
    expect(result!.aadmRole).toBe(AadmVariableRole.BgBase);
    expect(result!.confidence).toBe(MappingConfidence.Inferred);
    expect(result!.inferredFrom).toBe(InferenceSource.NodeInspection);
  });

  it('resolves an accent/text-accent ambiguity on outline-color to AccentPrimary', () => {
    // outline-color hints: [AccentPrimary] only.
    // Intersection with [AccentPrimary, TextAccent]: [AccentPrimary] → Inferred.
    const result = mapper.resolveByInspection(
      ambiguous('--brand-color', [AadmVariableRole.AccentPrimary, AadmVariableRole.TextAccent]),
      ctx('outline-color'),
    );
    expect(result!.aadmRole).toBe(AadmVariableRole.AccentPrimary);
    expect(result!.confidence).toBe(MappingConfidence.Inferred);
  });

  it('resolves a text-decoration-color usage to TextAccent', () => {
    const result = mapper.resolveByInspection(
      ambiguous('--link-color', [AadmVariableRole.TextAccent, AadmVariableRole.AccentPrimary]),
      ctx('text-decoration-color'),
    );
    expect(result!.aadmRole).toBe(AadmVariableRole.TextAccent);
  });

  // TODO_FOR_AGENT: I might expect the caret-color to match the Text. Let's discuss this further.
  it('resolves a caret-color usage to AccentPrimary', () => {
    const result = mapper.resolveByInspection(
      ambiguous('--cursor-color', [AadmVariableRole.AccentPrimary, AadmVariableRole.TextAccent]),
      ctx('caret-color'),
    );
    expect(result!.aadmRole).toBe(AadmVariableRole.AccentPrimary);
  });

  it('preserves the original siteVariable on the resolved mapping', () => {
    const result = mapper.resolveByInspection(
      ambiguous('--custom-bg', [AadmVariableRole.BgBase, AadmVariableRole.TextPrimary, AadmVariableRole.TextInverse]),
      ctx('background-color'),
    );
    expect(result!.siteVariable).toBe(toCSSVariableName('--custom-bg'));
  });
});

// ---------------------------------------------------------------------------
// resolveByInspection: element-tag override
// ---------------------------------------------------------------------------

describe('ManualMapper.resolveByInspection: element-tag override', () => {
  it('narrows background-color on <input> to BgSunken', () => {
    // Candidates include BgBase, BgElevated, BgSunken, BgOverlay.
    // Element tag "input" overrides to BgSunken.
    const result = mapper.resolveByInspection(
      ambiguous('--field-bg', [
        AadmVariableRole.BgBase,
        AadmVariableRole.BgElevated,
        AadmVariableRole.BgSunken,
        AadmVariableRole.BgOverlay,
      ]),
      ctx('background-color', 'input'),
    );
    expect(result!.aadmRole).toBe(AadmVariableRole.BgSunken);
    expect(result!.confidence).toBe(MappingConfidence.Inferred);
  });

  it('narrows background-color on <textarea> to BgSunken', () => {
    const result = mapper.resolveByInspection(
      ambiguous('--editor-bg', [AadmVariableRole.BgBase, AadmVariableRole.BgSunken]),
      ctx('background-color', 'textarea'),
    );
    expect(result!.aadmRole).toBe(AadmVariableRole.BgSunken);
    expect(result!.confidence).toBe(MappingConfidence.Inferred);
  });

  it('does not apply element override when BgSunken is not a candidate', () => {
    // If the ambiguous set doesn't include BgSunken, the override cannot apply.
    // Falls through to general intersection.
    const result = mapper.resolveByInspection(
      ambiguous('--panel-bg', [AadmVariableRole.BgBase, AadmVariableRole.TextPrimary, AadmVariableRole.TextInverse]),
      ctx('background-color', 'input'),
    );
    // General intersection: [BgBase, BgElevated, BgSunken, BgOverlay] ∩ [BgBase, TextPrimary, TextInverse] = [BgBase]
    expect(result!.aadmRole).toBe(AadmVariableRole.BgBase);
  });

  it('ignores element override for non-background properties', () => {
    // element-tag override only applies to background-color / background.
    const result = mapper.resolveByInspection(
      ambiguous('--input-text', [AadmVariableRole.TextPrimary, AadmVariableRole.TextSecondary, AadmVariableRole.TextAccent, AadmVariableRole.TextInverse]),
      ctx('color', 'input'),
    );
    // color hints: [TextPrimary, TextSecondary, TextAccent, TextInverse] — all 4 match → null
    expect(result).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// resolveByInspection: multiple or zero intersection -> null
// ---------------------------------------------------------------------------

describe('ManualMapper.resolveByInspection: unresolvable by inspection', () => {
  it('returns null when all bg candidates intersect with background-color hints', () => {
    // Ambiguous set is already [BgBase, BgElevated, BgSunken, BgOverlay].
    // Intersection with background-color hints is all 4 → multiple → null.
    const result = mapper.resolveByInspection(
      ambiguous('--some-bg', [
        AadmVariableRole.BgBase,
        AadmVariableRole.BgElevated,
        AadmVariableRole.BgSunken,
        AadmVariableRole.BgOverlay,
      ]),
      ctx('background-color'),
    );
    expect(result).toBeNull();
  });

  it('returns null when all text candidates intersect with color hints', () => {
    const result = mapper.resolveByInspection(
      ambiguous('--some-text', [
        AadmVariableRole.TextPrimary,
        AadmVariableRole.TextSecondary,
        AadmVariableRole.TextAccent,
        AadmVariableRole.TextInverse,
      ]),
      ctx('color'),
    );
    expect(result).toBeNull();
  });

  it('returns null when intersection is empty (incompatible CSS property)', () => {
    // border-color hints are [BorderDefault, BorderSubtle].
    // Candidates are [BgBase, TextPrimary] → intersection empty → null.
    const result = mapper.resolveByInspection(
      ambiguous('--weird-var', [AadmVariableRole.BgBase, AadmVariableRole.TextPrimary]),
      ctx('border-top-color'),
    );
    expect(result).toBeNull();
  });

  it('returns null for an unknown CSS property', () => {
    const result = mapper.resolveByInspection(
      ambiguous('--custom-var', [AadmVariableRole.BgBase, AadmVariableRole.TextPrimary]),
      ctx('--custom-property'),
    );
    expect(result).toBeNull();
  });

  it('returns null for an empty CSS property string', () => {
    const result = mapper.resolveByInspection(
      ambiguous('--custom-var', [AadmVariableRole.BgBase]),
      ctx(''),
    );
    expect(result).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// resolveByGesture: always resolves
// ---------------------------------------------------------------------------

describe('ManualMapper.resolveByGesture', () => {
  it('returns Manual confidence with the user-chosen role', () => {
    const result = mapper.resolveByGesture(
      ambiguous('--mystery-var', [AadmVariableRole.TextPrimary, AadmVariableRole.BgBase]),
      AadmVariableRole.TextSecondary,
    );
    expect(result.aadmRole).toBe(AadmVariableRole.TextSecondary);
    expect(result.confidence).toBe(MappingConfidence.Manual);
    expect(result.inferredFrom).toBe(InferenceSource.UserGesture);
  });

  it('accepts a role not in candidateRoles (user overrides the suggestions)', () => {
    const result = mapper.resolveByGesture(
      ambiguous('--mystery-var', [AadmVariableRole.TextPrimary]),
      AadmVariableRole.AccentGlow,
    );
    expect(result.aadmRole).toBe(AadmVariableRole.AccentGlow);
  });

  it('preserves the original siteVariable', () => {
    const result = mapper.resolveByGesture(
      ambiguous('--my-var', []),
      AadmVariableRole.BgBase,
    );
    expect(result.siteVariable).toBe(toCSSVariableName('--my-var'));
  });

  it('works on a variable with no candidates (fully unresolved by luminance)', () => {
    const result = mapper.resolveByGesture(
      ambiguous('--spacing-token', []),
      AadmVariableRole.BgBase,
    );
    expect(result.aadmRole).toBe(AadmVariableRole.BgBase);
    expect(result.confidence).toBe(MappingConfidence.Manual);
  });
});
