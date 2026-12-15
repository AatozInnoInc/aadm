/**
 * Comparison context: a disagreement between the oracle and the candidate.
 *
 * Every kind carries only content-free fields (checkpoint, roles, guess sets,
 * thresholds), so the fingerprint derived from it never names a site, an
 * input or a value. The specimen id travels alongside for sampling only.
 */
export type Divergence =
  | OutcomeDivergence
  | GuessDivergence
  | SufficiencyDivergence
  | ContrastDivergence
  | UnreadableOutputDivergence;

/** The checkpoint resolved a specimen to a different outcome than the verdict. */
export interface OutcomeDivergence {
  readonly kind: 'outcome';
  readonly subjectId: string;
  readonly checkpoint: string;
  readonly expected: string;
  readonly actual: string;
}

/** The candidate offered guesses, and the expected outcome was not among them. */
export interface GuessDivergence {
  readonly kind: 'guesses';
  readonly subjectId: string;
  readonly expected: string;
  readonly guesses: ReadonlyArray<string>;
}

/** The candidate's site-level stop decision disagrees with the specified rule. */
export interface SufficiencyDivergence {
  readonly kind: 'sufficiency';
  readonly subjectId: string;
  readonly expected: boolean;
  readonly actual: boolean;
}

/** A theme colour pair falls short of its contrast target. */
export interface ContrastDivergence {
  readonly kind: 'contrast';
  readonly subjectId: string;
  readonly foreground: string;
  readonly background: string;
  readonly target: number;
}

/** A specimen expected to be readable text is painted with a colour that cannot be read. */
export interface UnreadableOutputDivergence {
  readonly kind: 'unreadable';
  readonly subjectId: string;
  readonly expected: string;
  readonly actual: string;
}
