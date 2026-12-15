/**
 * Named intermediate states that both the candidate and the oracle expose.
 * A trace records which checkpoint settled each specimen, so a divergence
 * says where a run first went wrong and not only that the output differs.
 */
export enum Checkpoint {
  /** Resolved by a prior approval held in a shared mapping library. */
  Library = 'C1',
  /** Resolved by a built-in name rule. */
  Alias = 'C2',
  /** Resolved by colour analysis with a single guess. */
  Luminance = 'C3',
  /** Left unresolved, with zero or more guesses for a human to pick from. */
  Ambiguous = 'C4',
  /** Site-level decision on whether the first tier alone is enough. */
  Sufficiency = 'C5',
  /** The theme's colours painted onto the resolved roles. */
  ThemedOutput = 'C6',
}

/** Outcome reported when a checkpoint leaves a specimen unresolved. */
export const AMBIGUOUS_OUTCOME = 'ambiguous';

/** Verdict meaning "this input should resolve to nothing", so staying ambiguous is correct. */
export const NO_ROLE = 'none';
