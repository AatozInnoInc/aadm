import type { Checkpoint } from './Checkpoint';

/**
 * Checkpointing context: what the candidate did with one specimen, in the
 * verifier's own language. Adapters translate their system's results into
 * observations so the core never learns a candidate's domain types.
 */
export interface Observation {
  readonly specimenId: string;
  /** The checkpoint that settled the specimen. */
  readonly checkpoint: Checkpoint;
  /** The resolved outcome, or AMBIGUOUS_OUTCOME when nothing was resolved. */
  readonly outcome: string;
  /** Guesses offered when the specimen was left ambiguous. Empty when there were none. */
  readonly guesses: ReadonlyArray<string>;
}
