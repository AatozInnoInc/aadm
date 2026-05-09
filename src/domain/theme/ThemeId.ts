/**
 * Stable, opaque identifier for a theme.
 *
 * Assigned at publish time (marketplace) or fixed at build time (built-ins).
 * The ID is independent of display name — themes can be renamed without
 * changing their identity.
 *
 * Convention: built-in themes use the "builtin/" prefix. Marketplace themes
 * use "publisher/theme-slug". No other format is enforced at the type level;
 * uniqueness is the responsibility of the issuing authority (build system or
 * marketplace registry).
 *
 * Display name uniqueness is enforced in the marketplace; the user's
 * ThemeLibrary must not contain two themes with the same display name.
 */
export type ThemeId = string & { readonly __brand: 'ThemeId' };

export function toThemeId(value: string | null | undefined): ThemeId {
  if (value == null || value.trim() === '') {
    throw new Error('ThemeId must be a non-empty string');
  }
  return value as ThemeId;
}

/** IDs for themes shipped with the extension. */
export const BUILTIN_THEME_IDS = {
  Synthwave: 'builtin/synthwave' as ThemeId,
  ClassicDark: 'builtin/classic-dark' as ThemeId,
} as const;
