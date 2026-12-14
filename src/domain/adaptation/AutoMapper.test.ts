import { describe, expect, it } from 'vitest';
import { toCSSVariableName, toDomainName } from '../../shared/primitives';
import { AadmVariableRole } from './AadmVariableRole';
import { AutoMapper, isSufficientForInjection } from './AutoMapper';
import type { ISharedMappingLibrary } from './ISharedMappingLibrary';
import { InferenceSource } from './InferenceSource';
import { MappingConfidence } from './MappingConfidence';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeVars(
  entries: ReadonlyArray<readonly [string, string]>,
): ReadonlyMap<ReturnType<typeof toCSSVariableName>, string> {
  return new Map(entries.map(([k, v]) => [toCSSVariableName(k), v]));
}

function mockLibrary(
  entries: ReadonlyArray<readonly [string, AadmVariableRole]>,
): ISharedMappingLibrary {
  const map = new Map(entries.map(([k, v]) => [toCSSVariableName(k), v]));
  return { lookup: (name) => map.get(name) };
}

const mapper = new AutoMapper();

// ---------------------------------------------------------------------------
// Pass 1 — Alias dictionary (High confidence)
// ---------------------------------------------------------------------------

describe('AutoMapper — Pass 1: alias dictionary', () => {
  it('maps --background to BgBase at High confidence', () => {
    const result = mapper.map(makeVars([['--background', '#ffffff']]));
    expect(result.confident).toHaveLength(1);
    expect(result.confident[0]).toMatchObject({
      aadmRole: AadmVariableRole.BgBase,
      confidence: MappingConfidence.High,
      inferredFrom: InferenceSource.NameMatch,
    });
    expect(result.ambiguous).toHaveLength(0);
  });

  it('maps --color-canvas-default to BgBase', () => {
    const result = mapper.map(makeVars([['--color-canvas-default', '#ffffff']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.BgBase);
    expect(result.confident[0]?.confidence).toBe(MappingConfidence.High);
  });

  it('maps --color-fg-default to TextPrimary', () => {
    const result = mapper.map(makeVars([['--color-fg-default', '#1f2328']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.TextPrimary);
  });

  it('maps --color-border-default to BorderDefault', () => {
    const result = mapper.map(makeVars([['--color-border-default', '#d0d7de']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.BorderDefault);
  });

  it('maps --foreground to TextPrimary', () => {
    const result = mapper.map(makeVars([['--foreground', '#020817']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.TextPrimary);
  });

  it('maps --destructive to Error', () => {
    const result = mapper.map(makeVars([['--destructive', '#ef4444']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.Error);
  });

  it('maps --ring to AccentPrimary', () => {
    const result = mapper.map(makeVars([['--ring', '#7f77dd']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.AccentPrimary);
  });

  it('maps a GitHub Primer success variable', () => {
    const result = mapper.map(makeVars([['--color-fg-success', '#1a7f37']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.Success);
  });

  it('correctly maps a set of mixed alias variables from a single site', () => {
    const vars = makeVars([
      ['--color-canvas-default', '#ffffff'],
      ['--color-fg-default', '#1f2328'],
      ['--color-border-default', '#d0d7de'],
      ['--color-accent-emphasis', '#0969da'],
      ['--color-danger-fg', '#d1242f'],
    ]);
    const result = mapper.map(vars);

    expect(result.confident).toHaveLength(5);
    expect(result.ambiguous).toHaveLength(0);

    const roles = result.confident.map((m) => m.aadmRole);
    expect(roles).toContain(AadmVariableRole.BgBase);
    expect(roles).toContain(AadmVariableRole.TextPrimary);
    expect(roles).toContain(AadmVariableRole.BorderDefault);
    expect(roles).toContain(AadmVariableRole.AccentPrimary);
    expect(roles).toContain(AadmVariableRole.Error);
  });
});

// ---------------------------------------------------------------------------
// Pass 1 — SharedMappingLibrary (High confidence, takes priority)
// ---------------------------------------------------------------------------

describe('AutoMapper — Pass 1: SharedMappingLibrary', () => {
  it('resolves a variable via the library at High confidence', () => {
    const library = mockLibrary([['--brand-surface', AadmVariableRole.BgBase]]);
    const result = mapper.map(makeVars([['--brand-surface', '#1c1c2e']]), library);
    expect(result.confident[0]).toMatchObject({
      aadmRole: AadmVariableRole.BgBase,
      confidence: MappingConfidence.High,
      inferredFrom: InferenceSource.NameMatch,
    });
  });

  it('library match takes priority over alias dictionary', () => {
    // --ring matches the alias → AccentPrimary, but library overrides to BgBase
    const library = mockLibrary([['--ring', AadmVariableRole.BgBase]]);
    const result = mapper.map(makeVars([['--ring', '#7f77dd']]), library);
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.BgBase);
  });

  it('falls through to alias dictionary when library has no entry', () => {
    const library = mockLibrary([]); // empty
    const result = mapper.map(makeVars([['--background', '#ffffff']]), library);
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.BgBase);
  });
});

// ---------------------------------------------------------------------------
// Pass 2 — Luminance analysis (Medium confidence)
// ---------------------------------------------------------------------------

describe('AutoMapper: Pass 2: luminance analysis', () => {
  it('classifies a vivid red as Error at Medium confidence', () => {
    const result = mapper.map(makeVars([['--unknown-red', '#d93025']]));
    expect(result.confident[0]).toMatchObject({
      aadmRole: AadmVariableRole.Error,
      confidence: MappingConfidence.Medium,
      inferredFrom: InferenceSource.LuminanceAnalysis,
    });
  });

  it('classifies a vivid green as Success', () => {
    const result = mapper.map(makeVars([['--unknown-green', '#1e8e3e']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.Success);
    expect(result.confident[0]?.confidence).toBe(MappingConfidence.Medium);
  });

  it('classifies a vivid yellow as Warning', () => {
    const result = mapper.map(makeVars([['--unknown-yellow', '#f9ab00']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.Warning);
  });

  it('classifies Synthwave AccentPrimary (#f92aad) as AccentPrimary', () => {
    const result = mapper.map(makeVars([['--brand-accent', '#f92aad']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.AccentPrimary);
  });

  it('classifies Synthwave TextAccent (#36f9f6) as TextAccent', () => {
    const result = mapper.map(makeVars([['--brand-cyan', '#36f9f6']]));
    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.TextAccent);
  });
});

// ---------------------------------------------------------------------------
// Ambiguous — variables that cannot be resolved to a single role
// ---------------------------------------------------------------------------

describe('AutoMapper — Ambiguous set', () => {
  it('places an unrecognised name with a neutral color into ambiguous', () => {
    const result = mapper.map(makeVars([['--totally-custom-var', '#6b7280']]));
    expect(result.confident).toHaveLength(0);
    expect(result.ambiguous).toHaveLength(1);
    expect(result.ambiguous[0]?.siteVariable).toBe(toCSSVariableName('--totally-custom-var'));
  });

  it('places a variable with an unparseable value into ambiguous with empty candidates', () => {
    const result = mapper.map(makeVars([['--custom-var', 'var(--other)']]));
    expect(result.ambiguous[0]?.candidateRoles).toHaveLength(0);
  });

  it('places a variable with a pixel value into ambiguous', () => {
    const result = mapper.map(makeVars([['--spacing-lg', '24px']]));
    expect(result.ambiguous).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Invariants
// ---------------------------------------------------------------------------

describe('AutoMapper — invariants', () => {
  it('accounts for every input variable in exactly one output set', () => {
    const vars = makeVars([
      ['--background', '#ffffff'],
      ['--foreground', '#020817'],
      ['--unknown-a', '#6b7280'],
      ['--unknown-b', 'var(--other)'],
      ['--unknown-red', '#d93025'],
    ]);
    const result = mapper.map(vars);
    const outputCount = result.confident.length + result.ambiguous.length;
    expect(outputCount).toBe(vars.size);
  });

  it('never places the same variable in both confident and ambiguous', () => {
    const vars = makeVars([
      ['--background', '#ffffff'],
      ['--foreground', '#020817'],
      ['--brand-accent', '#f92aad'],
      ['--gray-mid', '#9ca3af'],
    ]);
    const result = mapper.map(vars);

    const confidentNames = new Set(result.confident.map((m) => m.siteVariable));
    for (const entry of result.ambiguous) {
      expect(confidentNames.has(entry.siteVariable)).toBe(false);
    }
  });

  it('returns empty sets for an empty input map', () => {
    const result = mapper.map(new Map());
    expect(result.confident).toHaveLength(0);
    expect(result.ambiguous).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// isSufficientForInjection
// ---------------------------------------------------------------------------

describe('isSufficientForInjection', () => {
  it('returns false when confident set is empty', () => {
    expect(isSufficientForInjection({ confident: [], ambiguous: [] })).toBe(false);
  });

  it('returns false when only some required roles are covered', () => {
    const partial = mapper.map(makeVars([['--background', '#fff']]));
    expect(isSufficientForInjection(partial)).toBe(false);
  });

  // TODO_FOR_AGENT: We should NOT rely on a hard-coded list related to REQUIRED_ROLES. We should actually use REQUIRED_ROLES, throwing an exception when we have not explicitly handled a new entry in REQUIRED_ROLES
  it('returns true when all REQUIRED_ROLES are present in the confident set', () => {
    // Build a confident set that covers every required role.
    // Use the alias dictionary to resolve them via a full shadcn-style site.
    const shadcnVars = makeVars([
      ['--background', '#ffffff'],
      ['--foreground', '#020817'],
      ['--card', '#ffffff'],
      ['--popover', '#ffffff'],
      ['--primary', '#0f172a'],
      ['--primary-foreground', '#f8fafc'],
      ['--muted', '#f1f5f9'],
      ['--muted-foreground', '#64748b'],
      ['--accent-foreground', '#0f172a'],
      ['--border', '#e2e8f0'],
      ['--input', '#e2e8f0'],
      ['--ring', '#0f172a'],
      // Semantic — resolved via luminance since shadcn doesn't expose them as named vars
      ['--custom-error', '#ef4444'],
      ['--custom-success', '#22c55e'],
      ['--custom-warning', '#f59e0b'],
      // TextAccent — resolved via luminance (cyan-class color)
      ['--custom-link', '#06b6d4'],
      // TextInverse via alias
      ['--on-primary', '#ffffff'],
      // BorderSubtle — alias match required (luminance classifier returns two border candidates)
      ['--color-border-muted', '#d0d7de'],
    ]);
    const result = mapper.map(shadcnVars);
    expect(isSufficientForInjection(result)).toBe(true);
  });

  it('uses domain name from a MappingProposal context (smoke test)', () => {
    // Confirm toDomainName does not throw for a valid domain.
    expect(() => toDomainName('github.com')).not.toThrow();
  });
});
