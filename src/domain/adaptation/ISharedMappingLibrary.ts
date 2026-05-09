import type { CSSVariableName } from '../../shared/primitives';
import type { AadmVariableRole } from './AadmVariableRole';

/**
 * Read interface for the SharedMappingLibrary as seen by the AutoMapper.
 *
 * The AutoMapper queries the library at the start of Pass 1 for each
 * variable name. A hit carries MappingConfidence.High — equivalent to a
 * built-in alias match — because it originated from a prior user-approved
 * mapping on another site.
 *
 * Full entity and repository implementation: Gate 7.
 */
export interface ISharedMappingLibrary {
  /** Returns the approved role for the given variable name, or undefined if not in the library. */
  lookup(variableName: CSSVariableName): AadmVariableRole | undefined;
}
