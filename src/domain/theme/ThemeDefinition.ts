import { AadmVariableRole, REQUIRED_ROLES } from '../adaptation/AadmVariableRole';
import { ThemeId } from './ThemeId';

/**
 * Color values keyed by AadmVariableRole.
 * All REQUIRED_ROLES must be present; AccentGlow is optional (only used when glowEnabled is true).
 */
export type ThemeVariables = Readonly<Partial<Record<AadmVariableRole, string>>>;

/**
 * The definition of a theme — identity, display name, and color values.
 * Applies uniformly to built-in and marketplace-imported themes.
 * Value object — immutable after construction.
 */
export interface ThemeDefinition {
  readonly id: ThemeId;
  readonly displayName: string;
  readonly variables: ThemeVariables;
  readonly glowEnabled: boolean;
}

/**
 * Creates a validated ThemeDefinition.
 * Throws if displayName is blank or any REQUIRED_ROLES value is missing.
 */
export function createThemeDefinition(
  id: ThemeId,
  displayName: string | null | undefined,
  variables: ThemeVariables,
  glowEnabled: boolean,
): ThemeDefinition {
  if (displayName == null || displayName.trim() === '') {
    throw new Error('ThemeDefinition displayName must not be blank');
  }
  for (const role of REQUIRED_ROLES) {
    if (!variables[role]) {
      throw new Error(`ThemeDefinition "${displayName}" is missing required role: ${role}`);
    }
  }
  return { id, displayName, variables, glowEnabled };
}
