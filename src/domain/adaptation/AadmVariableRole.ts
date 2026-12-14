/**
 * Semantic roles for the extension's internal CSS custom properties.
 *
 * Each value is the suffix of the corresponding --aadm-* variable,
 * so the full variable name is always `--aadm-${role}`.
 *
 * AccentGlow is only applied when ThemeProfile.glowEnabled is true.
 */
export enum AadmVariableRole {
  // Surfaces
  BgBase = 'bg-base',
  BgElevated = 'bg-elevated',
  BgSunken = 'bg-sunken',
  BgOverlay = 'bg-overlay',

  // Text
  TextPrimary = 'text-primary',
  TextSecondary = 'text-secondary',
  TextAccent = 'text-accent',
  TextInverse = 'text-inverse',

  // Borders
  BorderSubtle = 'border-subtle',
  BorderDefault = 'border-default',

  // Accents
  AccentPrimary = 'accent-primary',
  AccentGlow = 'accent-glow',

  // Semantic
  Success = 'success',
  Warning = 'warning',
  Error = 'error',
}

/** Converts a role to its full CSS custom property name. */
export function roleToVariableName(role: AadmVariableRole): `--aadm-${AadmVariableRole}` {
  return `--aadm-${role}`;
}

/**
 * Roles that must be resolved for a MappingProposal to be considered sufficient.
 * AccentGlow is excluded — it is opt-in per theme.
 */
export const REQUIRED_ROLES: ReadonlySet<AadmVariableRole> = new Set([
  AadmVariableRole.BgBase,
  AadmVariableRole.BgElevated,
  AadmVariableRole.BgSunken,
  AadmVariableRole.BgOverlay,
  AadmVariableRole.TextPrimary,
  AadmVariableRole.TextSecondary,
  AadmVariableRole.TextAccent,
  AadmVariableRole.TextInverse,
  AadmVariableRole.BorderSubtle,
  AadmVariableRole.BorderDefault,
  AadmVariableRole.AccentPrimary,
  AadmVariableRole.Success,
  AadmVariableRole.Warning,
  AadmVariableRole.Error,
]);
