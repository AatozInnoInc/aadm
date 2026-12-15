import { toCSSVariableName } from '../../shared/primitives';
import {
  AutoMapper,
  type AutoMapperResult,
  type IAutoMapper,
} from '../../domain/adaptation/AutoMapper';
import type { ISharedMappingLibrary } from '../../domain/adaptation/ISharedMappingLibrary';
import { MappingConfidence } from '../../domain/adaptation/MappingConfidence';
import type { VariableMapping } from '../../domain/adaptation/VariableMapping';
import { AMBIGUOUS_OUTCOME, Checkpoint } from '../core/Checkpoint';
import type { Observation } from '../core/Observation';
import type { Site } from '../core/Specimen';
import type { CandidatePort } from '../core/Verifier';
import { specimenId } from './SeedCorpus';

/**
 * Anti-corruption layer between AADM's adaptation context and the verifier.
 *
 * Runs the real AutoMapper over a whole site (the Tier A input) and
 * translates its result into observations. It does not re-implement any
 * mapping pass. The one thing AutoMapper does not report is which name pass
 * matched, because library and alias hits share InferenceSource.NameMatch, so
 * the adapter asks the library directly: a name the library knows was
 * resolved at C1, because AutoMapper queries the library first.
 */
export class AadmCandidate implements CandidatePort {
  constructor(
    private readonly mapper: IAutoMapper = new AutoMapper(),
    private readonly library?: ISharedMappingLibrary,
  ) {}

  /** Runs AutoMapper on a site's variables exactly as Tier A would. */
  mapSite(site: Site): AutoMapperResult {
    const variables = new Map(
      site.specimens.map((specimen) => [toCSSVariableName(specimen.input), specimen.value]),
    );
    return this.mapper.map(variables, this.library);
  }

  observe(site: Site): ReadonlyArray<Observation> {
    const result = this.mapSite(site);
    const confident = result.confident.map((mapping) => ({
      specimenId: specimenId(site.id, mapping.siteVariable),
      checkpoint: this.checkpointOf(mapping),
      outcome: mapping.aadmRole,
      guesses: [],
    }));
    const ambiguous = result.ambiguous.map((mapping) => ({
      specimenId: specimenId(site.id, mapping.siteVariable),
      checkpoint: Checkpoint.Ambiguous,
      outcome: AMBIGUOUS_OUTCOME,
      guesses: mapping.candidateRoles.map((role) => role as string),
    }));
    return [...confident, ...ambiguous];
  }

  private isLibraryHit(mapping: VariableMapping): boolean {
    return this.library?.lookup(mapping.siteVariable) !== undefined;
  }

  private checkpointOf(mapping: VariableMapping): Checkpoint {
    if (mapping.confidence === MappingConfidence.Medium) return Checkpoint.Luminance;
    if (mapping.confidence === MappingConfidence.High) {
      return this.isLibraryHit(mapping) ? Checkpoint.Library : Checkpoint.Alias;
    }
    throw new Error(
      `AutoMapper returned ${mapping.confidence} confidence for "${mapping.siteVariable}", which Tier A never produces`,
    );
  }
}
