import type { CSSVariableName } from '../../shared/primitives';
import { AadmVariableRole } from './AadmVariableRole';
import type { ISharedMappingLibrary } from './ISharedMappingLibrary';
import type { VariableMapping } from './VariableMapping';

export interface LibraryEntry {
  readonly variableName: CSSVariableName;
  readonly role: AadmVariableRole;
}

/**
 * SharedMappingLibrary: a cross-site dictionary of approved CSS variable
 * name -> AadmVariableRole assignments.
 *
 * Accumulated from every user-approved MappingProposal. When the AutoMapper
 * encounters a new site it queries this library first (Pass 1a). A hit
 * carries MappingConfidence.High, which is equivalent to a built-in alias match,
 * because it originated from a prior user approval.
 *
 * Framework-based sites benefit immediately: a Vue site approved on one
 * domain contributes its variable patterns, and the next Vue site the user
 * visits resolves those same patterns at High confidence without running
 * further analysis.
 *
 * If the same variable name is contributed with a different role on a later
 * site, the most recent approval overwrites the prior one (RISK: Cat vs mouse problem where we chase the problem in circles)
 *
 * Immutable. contribute() returns a new instance; the original is unchanged.
 */
export class SharedMappingLibrary implements ISharedMappingLibrary {
  private constructor(
    private readonly entries: ReadonlyMap<CSSVariableName, AadmVariableRole>,
  ) {}

  static createEmpty(): SharedMappingLibrary {
    return new SharedMappingLibrary(new Map());
  }

  /**
   * Reconstructs a library from a flat list of entries. Used by the
   * repository when loading from storage.
   */
  static fromEntries(entries: ReadonlyArray<LibraryEntry>): SharedMappingLibrary {
    const map = new Map<CSSVariableName, AadmVariableRole>(
      entries.map(({ variableName, role }) => [variableName, role]),
    );
    return new SharedMappingLibrary(map);
  }

  /** ISharedMappingLibrary. Queried by AutoMapper Pass 1a. */
  lookup(variableName: CSSVariableName): AadmVariableRole | undefined {
    return this.entries.get(variableName);
  }

  /**
   * Returns a new SharedMappingLibrary that includes all the given mappings.
   * Called when a MappingProposal is resolved (user approves the proposal).
   * Returns `this` unchanged if the mappings array is empty.
   */
  contribute(mappings: ReadonlyArray<VariableMapping>): SharedMappingLibrary {
    if (mappings.length === 0)
      return this;

    const next = new Map(this.entries);
    for (const mapping of mappings) {
      next.set(mapping.siteVariable, mapping.aadmRole);
    }
    return new SharedMappingLibrary(next);
  }

  /** Number of variable --> role entries in the library. */
  get size(): number {
    return this.entries.size;
  }

  /**
   * Returns all entries as a flat array, suitable for serialization by the
   * repository layer.
   */
  all(): ReadonlyArray<LibraryEntry> {
    return [...this.entries.entries()].map(([variableName, role]) => ({ variableName, role }));
  }
}
