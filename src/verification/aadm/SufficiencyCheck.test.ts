import { describe, expect, it } from 'vitest';
import { REQUIRED_ROLES } from '../../domain/adaptation/AadmVariableRole';
import { AadmCandidate } from './AadmCandidate';
import { AadmVariableRole, libraryOf, siteOf } from './AdapterTestBuilders';
import { SufficiencyCheck } from './SufficiencyCheck';

const requiredRoles = [...REQUIRED_ROLES];
const allButError = requiredRoles.filter((role) => role !== AadmVariableRole.Error);

function variableFor(role: AadmVariableRole): string {
  return `--approved-${role}`;
}

describe('SufficiencyCheck (C5)', () => {
  it('agrees with the code when every required role is covered at High', () => {
    const candidate = new AadmCandidate(
      undefined,
      libraryOf(requiredRoles.map((role) => [variableFor(role), role] as const)),
    );
    const site = siteOf(requiredRoles.map((role) => [variableFor(role), '#123456'] as const));
    expect(new SufficiencyCheck(candidate).inspect(site)).toEqual([]);
  });

  it('agrees with the code when a required role is missing altogether', () => {
    const candidate = new AadmCandidate(
      undefined,
      libraryOf(allButError.map((role) => [variableFor(role), role] as const)),
    );
    const site = siteOf(allButError.map((role) => [variableFor(role), '#123456'] as const));
    expect(new SufficiencyCheck(candidate).inspect(site)).toEqual([]);
  });

  it('flags the known mismatch: the code stops at Tier A on a Medium-confidence role', () => {
    const candidate = new AadmCandidate(
      undefined,
      libraryOf(allButError.map((role) => [variableFor(role), role] as const)),
    );
    const site = siteOf([
      ...allButError.map((role) => [variableFor(role), '#123456'] as const),
      ['--brand-red', '#d32f2f'],
    ]);
    expect(new SufficiencyCheck(candidate).inspect(site)).toEqual([
      { kind: 'sufficiency', subjectId: 'fixture', expected: false, actual: true },
    ]);
  });
});
