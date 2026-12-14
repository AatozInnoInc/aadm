import type { CSSVariableName } from '../../shared/primitives';
import type { AadmVariableRole } from './AadmVariableRole';

/**
 * A site CSS variable for which the AutoMapper could not produce a single
 * confident role assignment. Carries candidate roles for the ManualMapper
 * or node picker to resolve.
 *
 * Value object — immutable after construction.
 * Appears in the ambiguous set of a MappingProposal.
 */
export interface AmbiguousMapping {
  readonly siteVariable: CSSVariableName;
  /** One or more candidate roles identified during luminance analysis. May be empty if analysis found no candidates at all. */
  readonly candidateRoles: ReadonlyArray<AadmVariableRole>;
}
