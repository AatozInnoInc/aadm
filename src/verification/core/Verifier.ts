import type { Tally, VerificationSummary } from './Baseline';
import {
  compareGuesses,
  compareOutcome,
  isGuessCheckApplicable,
  outcomeMatches,
} from './Comparator';
import type { Divergence } from './Divergence';
import type { Observation } from './Observation';
import type { Corpus, Site } from './Specimen';
import { clusterDivergences } from './Triage';

/**
 * Port that an adapter implements to run its system (the candidate) on one
 * site and translate the result into observations. It must return exactly
 * one observation per specimen.
 */
export interface CandidatePort {
  observe(site: Site): ReadonlyArray<Observation>;
}

/** A check that looks at a whole site's observations, such as a stop decision or rendered output. */
export interface SiteCheck {
  inspect(site: Site, observations: ReadonlyMap<string, Observation>): ReadonlyArray<Divergence>;
}

/** A check that does not depend on any specimen, such as a theme's own colour contrast. */
export interface StandaloneCheck {
  inspect(): ReadonlyArray<Divergence>;
}

export interface VerificationChecks {
  readonly siteChecks?: ReadonlyArray<SiteCheck>;
  readonly standaloneChecks?: ReadonlyArray<StandaloneCheck>;
}

export interface VerificationRun {
  readonly summary: VerificationSummary;
  readonly observations: ReadonlyArray<Observation>;
  readonly divergences: ReadonlyArray<Divergence>;
  /** Outcome match rate split by the checkpoint that settled each specimen. */
  readonly matchRateByCheckpoint: ReadonlyMap<string, Tally>;
}

export function runVerification(
  corpus: Corpus,
  candidate: CandidatePort,
  checks: VerificationChecks = {},
): VerificationRun {
  const observations: Observation[] = [];
  const divergences: Divergence[] = [];
  const byCheckpoint = new Map<string, { passed: number; checked: number }>();
  let matched = 0;
  let total = 0;
  let guessesChecked = 0;
  let guessesPassed = 0;

  for (const site of corpus.sites) {
    const siteObservations = indexObservations(site, candidate.observe(site));

    for (const specimen of site.specimens) {
      const observation = siteObservations.get(specimen.id);
      if (observation === undefined) {
        throw new Error(`Candidate returned no observation for specimen "${specimen.id}"`);
      }
      observations.push(observation);

      const isMatch = outcomeMatches(specimen, observation);
      const tally = byCheckpoint.get(observation.checkpoint) ?? { passed: 0, checked: 0 };
      tally.checked += 1;
      total += 1;
      if (isMatch) {
        tally.passed += 1;
        matched += 1;
      }
      byCheckpoint.set(observation.checkpoint, tally);

      const outcomeDivergence = compareOutcome(specimen, observation);
      if (outcomeDivergence !== undefined) divergences.push(outcomeDivergence);

      if (isGuessCheckApplicable(specimen, observation)) {
        guessesChecked += 1;
        const guessDivergence = compareGuesses(specimen, observation);
        if (guessDivergence === undefined) guessesPassed += 1;
        else divergences.push(guessDivergence);
      }
    }

    for (const check of checks.siteChecks ?? []) {
      divergences.push(...check.inspect(site, siteObservations));
    }
  }

  for (const check of checks.standaloneChecks ?? []) {
    divergences.push(...check.inspect());
  }

  return {
    summary: {
      corpus: corpus.version,
      matchRate: { passed: matched, checked: total },
      guessCheck: { passed: guessesPassed, checked: guessesChecked },
      clusters: clusterDivergences(divergences),
    },
    observations,
    divergences,
    matchRateByCheckpoint: new Map(
      [...byCheckpoint.entries()].sort(([a], [b]) => a.localeCompare(b)),
    ),
  };
}

function indexObservations(
  site: Site,
  observations: ReadonlyArray<Observation>,
): ReadonlyMap<string, Observation> {
  const indexed = new Map<string, Observation>();
  for (const observation of observations) {
    if (indexed.has(observation.specimenId)) {
      throw new Error(
        `Candidate returned two observations for specimen "${observation.specimenId}" in site "${site.id}"`,
      );
    }
    indexed.set(observation.specimenId, observation);
  }
  return indexed;
}
