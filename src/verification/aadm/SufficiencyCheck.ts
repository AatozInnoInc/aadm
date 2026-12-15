import { REQUIRED_ROLES } from '../../domain/adaptation/AadmVariableRole';
import {
  type AutoMapperResult,
  isSufficientForInjection,
} from '../../domain/adaptation/AutoMapper';
import { MappingConfidence } from '../../domain/adaptation/MappingConfidence';
import type { SufficiencyDivergence } from '../core/Divergence';
import type { Site } from '../core/Specimen';
import type { SiteCheck } from '../core/Verifier';
import type { AadmCandidate } from './AadmCandidate';

/**
 * Checkpoint C5: whether Tier A alone is enough to inject a theme.
 *
 * The specified rule (docs/ARCHITECTURE.md and HANDOFF.md, confirmed on
 * 2026-12-13) is that every required role must be covered at High
 * confidence. isSufficientForInjection also accepts Medium, so any site that
 * reaches coverage only through the luminance pass shows up here as a known
 * divergence until the code is changed.
 */
export function meetsSpecifiedSufficiency(result: AutoMapperResult): boolean {
  const coveredAtHigh = new Set(
    result.confident
      .filter((mapping) => mapping.confidence === MappingConfidence.High)
      .map((mapping) => mapping.aadmRole),
  );
  return [...REQUIRED_ROLES].every((role) => coveredAtHigh.has(role));
}

export class SufficiencyCheck implements SiteCheck {
  constructor(private readonly candidate: AadmCandidate) {}

  inspect(site: Site): ReadonlyArray<SufficiencyDivergence> {
    const result = this.candidate.mapSite(site);
    const expected = meetsSpecifiedSufficiency(result);
    const actual = isSufficientForInjection(result);
    if (expected === actual) return [];
    return [{ kind: 'sufficiency', subjectId: site.id, expected, actual }];
  }
}
