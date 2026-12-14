import type { CSSVariableName } from '../../shared/primitives';
import type { AadmVariableRole } from './AadmVariableRole';
import type { InferenceSource } from './InferenceSource';
import type { MappingConfidence } from './MappingConfidence';

/**
 * A resolved mapping from a single site CSS variable to an AadmVariableRole.
 * Value object — immutable after construction.
 *
 * Appears in the confident set of a MappingProposal.
 */
export interface VariableMapping {
  readonly siteVariable: CSSVariableName;
  readonly aadmRole: AadmVariableRole;
  readonly confidence: MappingConfidence;
  readonly inferredFrom: InferenceSource;
}
