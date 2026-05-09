import { AadmVariableRole } from '../adaptation/AadmVariableRole';
import { ThemeDefinition, createThemeDefinition } from './ThemeDefinition';
import { ThemeId, BUILTIN_THEME_IDS } from './ThemeId';

/**
 * The user's collection of available themes — built-in and marketplace-imported.
 *
 * Enforces display name uniqueness at install time: no two themes in the library
 * may share the same display name (per the ThemeId design contract).
 *
 * Immutable — all mutating operations return a new ThemeLibrary instance.
 */
export class ThemeLibrary {
  private constructor(private readonly themes: ReadonlyMap<ThemeId, ThemeDefinition>) {}

  static createEmpty(): ThemeLibrary {
    return new ThemeLibrary(new Map());
  }

  /**
   * Creates a library pre-seeded with the built-in themes shipped with the extension.
   * TODO: seed ClassicDark once its full color set is defined (open item in HANDOFF.md).
   * TODO: Validate these colors match what is defined in https://marketplace.visualstudio.com/items?itemName=RobbOwen.synthwave-vscode
   */
  static createWithBuiltins(): ThemeLibrary {
    const synthwave = createThemeDefinition(
      BUILTIN_THEME_IDS.Synthwave,
      "Synthwave '84",
      {
        [AadmVariableRole.BgBase]: '#2a2139',
        [AadmVariableRole.BgElevated]: '#34294f',
        [AadmVariableRole.BgSunken]: '#1e1626',
        [AadmVariableRole.BgOverlay]: '#241b2f',
        [AadmVariableRole.TextPrimary]: '#ffffff',
        [AadmVariableRole.TextSecondary]: '#848bbd',
        [AadmVariableRole.TextAccent]: '#36f9f6',
        [AadmVariableRole.TextInverse]: '#2a2139',
        [AadmVariableRole.BorderSubtle]: '#3d2f5e',
        [AadmVariableRole.BorderDefault]: '#534b7a',
        [AadmVariableRole.AccentPrimary]: '#f92aad',
        [AadmVariableRole.AccentGlow]: '#f92aad',
        [AadmVariableRole.Success]: '#72f1b8',
        [AadmVariableRole.Warning]: '#fede5d',
        [AadmVariableRole.Error]: '#fe4450',
      },
      true,
    );

    return new ThemeLibrary(new Map([[BUILTIN_THEME_IDS.Synthwave, synthwave]]));
  }

  get(id: ThemeId): ThemeDefinition | undefined {
    return this.themes.get(id);
  }

  has(id: ThemeId): boolean {
    return this.themes.has(id);
  }

  all(): ReadonlyArray<ThemeDefinition> {
    return [...this.themes.values()];
  }

  /**
   * Returns a new ThemeLibrary with the given theme added.
   * Throws if a different theme with the same display name already exists.
   */
  add(def: ThemeDefinition): ThemeLibrary {
    for (const existing of this.themes.values()) {
      if (existing.displayName === def.displayName && existing.id !== def.id) {
        throw new Error(
          `ThemeLibrary already contains a theme with display name "${def.displayName}"`,
        );
      }
    }
    const next = new Map(this.themes);
    next.set(def.id, def);
    return new ThemeLibrary(next);
  }

  /** Returns a new ThemeLibrary with the given theme removed. No-op if not present. */
  remove(id: ThemeId): ThemeLibrary {
    const next = new Map(this.themes);
    next.delete(id);
    return new ThemeLibrary(next);
  }
}
