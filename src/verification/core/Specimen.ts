/**
 * Corpus and oracle context: one recorded input plus the human-approved
 * verdict for it. Specimens are grouped into sites because the candidate
 * maps a whole site at once, the way it runs in production.
 */

/** One recorded input and the outcome the oracle expects for it. */
export interface Specimen {
  readonly id: string;
  readonly siteId: string;
  readonly input: string;
  readonly value: string;
  /** Expected outcome, or NO_ROLE when the input should stay unresolved. */
  readonly expected: string;
}

/** A group of specimens that the candidate processes in one run. */
export interface Site {
  readonly id: string;
  /** Free-form tags that a report can group by, such as design system or colour mode. */
  readonly tags: Readonly<Record<string, string>>;
  readonly specimens: ReadonlyArray<Specimen>;
}

/** A versioned, replayable set of sites. */
export interface Corpus {
  readonly version: string;
  readonly sites: ReadonlyArray<Site>;
}
