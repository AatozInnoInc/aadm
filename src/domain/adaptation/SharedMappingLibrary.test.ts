import { describe, expect, it } from 'vitest';
import { toCSSVariableName } from '../../shared/primitives';
import { AadmVariableRole } from './AadmVariableRole';
import { AutoMapper } from './AutoMapper';
import { InferenceSource } from './InferenceSource';
import { MappingConfidence } from './MappingConfidence';
import { SharedMappingLibrary } from './SharedMappingLibrary';
import type { VariableMapping } from './VariableMapping';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mapping(
  name: string,
  role: AadmVariableRole,
  confidence = MappingConfidence.High,
): VariableMapping {
  return {
    siteVariable: toCSSVariableName(name),
    aadmRole: role,
    confidence,
    inferredFrom: InferenceSource.NameMatch,
  };
}

// ---------------------------------------------------------------------------
// createEmpty
// ---------------------------------------------------------------------------

describe('SharedMappingLibrary.createEmpty', () => {
  it('starts with size 0', () => {
    expect(SharedMappingLibrary.createEmpty().size).toBe(0);
  });

  it('returns undefined for any lookup on an empty library', () => {
    const lib = SharedMappingLibrary.createEmpty();
    expect(lib.lookup(toCSSVariableName('--background'))).toBeUndefined();
  });

  it('returns an empty array from all()', () => {
    expect(SharedMappingLibrary.createEmpty().all()).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// contribute
// ---------------------------------------------------------------------------

describe('SharedMappingLibrary.contribute', () => {
  it('adds a single mapping and makes it retrievable', () => {
    const lib = SharedMappingLibrary.createEmpty().contribute([
      mapping('--brand-bg', AadmVariableRole.BgBase),
    ]);
    expect(lib.lookup(toCSSVariableName('--brand-bg'))).toBe(AadmVariableRole.BgBase);
    expect(lib.size).toBe(1);
  });

  it('adds multiple mappings in one call', () => {
    const lib = SharedMappingLibrary.createEmpty().contribute([
      mapping('--brand-bg', AadmVariableRole.BgBase),
      mapping('--brand-text', AadmVariableRole.TextPrimary),
      mapping('--brand-accent', AadmVariableRole.AccentPrimary),
    ]);
    expect(lib.size).toBe(3);
    expect(lib.lookup(toCSSVariableName('--brand-bg'))).toBe(AadmVariableRole.BgBase);
    expect(lib.lookup(toCSSVariableName('--brand-text'))).toBe(AadmVariableRole.TextPrimary);
    expect(lib.lookup(toCSSVariableName('--brand-accent'))).toBe(AadmVariableRole.AccentPrimary);
  });

  it('accumulates entries across chained contribute calls', () => {
    const lib = SharedMappingLibrary.createEmpty()
      .contribute([mapping('--a', AadmVariableRole.BgBase)])
      .contribute([mapping('--b', AadmVariableRole.TextPrimary)])
      .contribute([mapping('--c', AadmVariableRole.BorderDefault)]);

    expect(lib.size).toBe(3);
    expect(lib.lookup(toCSSVariableName('--a'))).toBe(AadmVariableRole.BgBase);
    expect(lib.lookup(toCSSVariableName('--b'))).toBe(AadmVariableRole.TextPrimary);
    expect(lib.lookup(toCSSVariableName('--c'))).toBe(AadmVariableRole.BorderDefault);
  });

  it('overwrites an existing entry when the same variable is contributed with a new role', () => {
    const lib = SharedMappingLibrary.createEmpty()
      .contribute([mapping('--surface', AadmVariableRole.BgBase)])
      .contribute([mapping('--surface', AadmVariableRole.BgElevated)]);

    expect(lib.lookup(toCSSVariableName('--surface'))).toBe(AadmVariableRole.BgElevated);
    expect(lib.size).toBe(1);
  });

  it('returns the same instance unchanged when given an empty array', () => {
    const lib = SharedMappingLibrary.createEmpty().contribute([
      mapping('--a', AadmVariableRole.BgBase),
    ]);
    const after = lib.contribute([]);
    expect(after).toBe(lib);
  });

  it('accepts mappings of any confidence level (all come from approved proposals)', () => {
    const lib = SharedMappingLibrary.createEmpty().contribute([
      { ...mapping('--high', AadmVariableRole.BgBase), confidence: MappingConfidence.High },
      { ...mapping('--medium', AadmVariableRole.TextPrimary), confidence: MappingConfidence.Medium },
      { ...mapping('--inferred', AadmVariableRole.BorderDefault), confidence: MappingConfidence.Inferred },
      { ...mapping('--manual', AadmVariableRole.AccentPrimary), confidence: MappingConfidence.Manual },
    ]);
    expect(lib.size).toBe(4);
  });
});

// ---------------------------------------------------------------------------
// Immutability
// ---------------------------------------------------------------------------

describe('SharedMappingLibrary immutability', () => {
  it('contribute does not mutate the original library', () => {
    const original = SharedMappingLibrary.createEmpty().contribute([
      mapping('--a', AadmVariableRole.BgBase),
    ]);
    original.contribute([mapping('--b', AadmVariableRole.TextPrimary)]);

    expect(original.size).toBe(1);
    expect(original.lookup(toCSSVariableName('--b'))).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// fromEntries (round-trip serialization)
// ---------------------------------------------------------------------------

describe('SharedMappingLibrary.fromEntries', () => {
  it('reconstructs a library identical to the original', () => {
    const original = SharedMappingLibrary.createEmpty().contribute([
      mapping('--bg', AadmVariableRole.BgBase),
      mapping('--fg', AadmVariableRole.TextPrimary),
    ]);

    const reconstructed = SharedMappingLibrary.fromEntries(original.all());

    expect(reconstructed.size).toBe(original.size);
    expect(reconstructed.lookup(toCSSVariableName('--bg'))).toBe(AadmVariableRole.BgBase);
    expect(reconstructed.lookup(toCSSVariableName('--fg'))).toBe(AadmVariableRole.TextPrimary);
  });

  it('creates an empty library from an empty array', () => {
    expect(SharedMappingLibrary.fromEntries([]).size).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Integration: AutoMapper uses the library at High confidence
// ---------------------------------------------------------------------------

describe('SharedMappingLibrary + AutoMapper integration', () => {
  it('a variable contributed from one site is resolved at High confidence on the next', () => {
    // Simulate: user approved --brand-surface --> BgBase on site A.
    const library = SharedMappingLibrary.createEmpty().contribute([
      mapping('--brand-surface', AadmVariableRole.BgBase, MappingConfidence.Medium),
    ]);

    // Site B also uses --brand-surface, but the alias dictionary doesn't know it.
    const mapper = new AutoMapper();
    const result = mapper.map(
      new Map([[toCSSVariableName('--brand-surface'), '#1c1c2e']]),
      library,
    );

    expect(result.confident).toHaveLength(1);
    expect(result.confident[0]).toMatchObject({
      aadmRole: AadmVariableRole.BgBase,
      confidence: MappingConfidence.High,
      inferredFrom: InferenceSource.NameMatch,
    });
    expect(result.ambiguous).toHaveLength(0);
  });

  it('library hit takes priority over Pass 2 luminance analysis', () => {
    // --custom-error would be resolved by luminance (vivid red --> Error VARIABLE) -- See Pass 2: Luminance analysis (Medium confidence) in AutoMapper.test.ts
    // Library overrides it to AccentPrimary (unusual but tests priority).
    const library = SharedMappingLibrary.createEmpty().contribute([
      mapping('--custom-error', AadmVariableRole.AccentPrimary),
    ]);

    const mapper = new AutoMapper();
    const result = mapper.map(
      new Map([[toCSSVariableName('--custom-error'), '#d93025']]),
      library,
    );

    expect(result.confident[0]?.aadmRole).toBe(AadmVariableRole.AccentPrimary);
    expect(result.confident[0]?.confidence).toBe(MappingConfidence.High);
  });

  it('variables not in the library still fall through to alias and luminance passes', () => {
    const library = SharedMappingLibrary.createEmpty(); // empty

    const mapper = new AutoMapper();
    const result = mapper.map(
      new Map([
        [toCSSVariableName('--background'), '#ffffff'], // alias --> BgBase
        [toCSSVariableName('--unknown-red'), '#d93025'], // luminance --> Error -- See Pass 2: Luminance analysis (Medium confidence) in AutoMapper.test.ts
      ]),
      library,
    );

    expect(result.confident).toHaveLength(2);
    const roles = result.confident.map((m) => m.aadmRole);
    expect(roles).toContain(AadmVariableRole.BgBase);
    expect(roles).toContain(AadmVariableRole.Error);
  });
});
