import type { CSSVariableName } from '../../shared/primitives';
import { AadmVariableRole, REQUIRED_ROLES } from './AadmVariableRole';
import type { AmbiguousMapping } from './AmbiguousMapping';
import { AliasDictionary } from './AliasDictionary';
import { parseColor } from './ColorParser';
import type { ISharedMappingLibrary } from './ISharedMappingLibrary';
import { InferenceSource } from './InferenceSource';
import { classifyCandidates } from './LuminanceClassifier';
import { MappingConfidence } from './MappingConfidence';
import type { VariableMapping } from './VariableMapping';

export interface AutoMapperResult {
  readonly confident: ReadonlyArray<VariableMapping>;
  readonly ambiguous: ReadonlyArray<AmbiguousMapping>;
}

export interface IAutoMapper {
  map(
    siteVariables: ReadonlyMap<CSSVariableName, string>,
    sharedLibrary?: ISharedMappingLibrary,
  ): AutoMapperResult;
}

/**
 * AutoMapper — automated variable mapping via two sequential passes.
 *
 * Pass 1 (name heuristics, High confidence):
 *   1a. Query the SharedMappingLibrary for prior approved mappings on other sites.
 *   1b. Check the built-in AliasDictionary of known CSS variable name patterns.
 *
 * Pass 2 (luminance analysis, Medium confidence):
 *   Parse the computed color value and classify by hue, saturation, and
 *   lightness. Only produces a confident result when exactly one role is
 *   plausible. Variables with multiple plausible roles are placed in the
 *   ambiguous set for the ManualMapper to resolve.
 *
 * Every input variable appears in exactly one output set (confident or
 * ambiguous). No variable is silently dropped.
 */
export class AutoMapper implements IAutoMapper {
  map(
    siteVariables: ReadonlyMap<CSSVariableName, string>,
    sharedLibrary?: ISharedMappingLibrary,
  ): AutoMapperResult {
    const confident: VariableMapping[] = [];
    const ambiguous: AmbiguousMapping[] = [];

    for (const [name, value] of siteVariables) {
      // Pass 1a — SharedMappingLibrary (prior approved mapping → High confidence)
      // TODO_FOR_AGENT: This is a NEGATIVE CHECK, which violates our rules in code-design-qa.mdc
      if (sharedLibrary !== undefined) {
        const libraryRole = sharedLibrary.lookup(name);
        if (libraryRole !== undefined) {
          confident.push({
            siteVariable: name,
            aadmRole: libraryRole,
            confidence: MappingConfidence.High,
            inferredFrom: InferenceSource.NameMatch,
          });
          continue;
        }
      }

      // Pass 1b — Alias dictionary (built-in name patterns → High confidence)
      const aliasRole = AliasDictionary.lookup(name);
      if (aliasRole !== undefined) {
        confident.push({
          siteVariable: name,
          aadmRole: aliasRole,
          confidence: MappingConfidence.High,
          inferredFrom: InferenceSource.NameMatch,
        });
        continue;
      }

      // Pass 2 — Luminance and saturation analysis
      const rgb = parseColor(value);
      if (rgb !== null) {
        const candidates = classifyCandidates(rgb);
        if (candidates.length === 1) {
          const role = candidates[0];
          if (role !== undefined) {
            confident.push({
              siteVariable: name,
              aadmRole: role,
              confidence: MappingConfidence.Medium,
              inferredFrom: InferenceSource.LuminanceAnalysis,
            });
            continue;
          }
        }
        // Multiple candidates → ambiguous
        ambiguous.push({ siteVariable: name, candidateRoles: candidates });
        continue;
      }

      // Unparseable value (var() reference, non-color, etc.) → ambiguous, no candidates
      ambiguous.push({ siteVariable: name, candidateRoles: [] });
    }

    return { confident, ambiguous };
  }
}

/**
 * Returns true when the AutoMapperResult covers all REQUIRED_ROLES at High
 * or Medium confidence, meaning the injection pipeline may stop at this
 * tier without proceeding to Tier B or Tier C.
 */
export function isSufficientForInjection(result: AutoMapperResult): boolean {
  const covered = new Set<AadmVariableRole>(result.confident.map((m) => m.aadmRole));
  for (const role of REQUIRED_ROLES) {
    if (!covered.has(role))
      return false;
  }
  return true;
}
