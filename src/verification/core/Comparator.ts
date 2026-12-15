import { AMBIGUOUS_OUTCOME, NO_ROLE } from './Checkpoint';
import type { GuessDivergence, OutcomeDivergence } from './Divergence';
import type { Observation } from './Observation';
import type { Specimen } from './Specimen';

/**
 * Comparison context: decides whether an observation agrees with the
 * specimen's verdict. Comparators change only through a reviewed pull
 * request, because loosening one is the easiest way to hide a cluster.
 */

/** True when the candidate's outcome is what the oracle expects. */
export function outcomeMatches(specimen: Specimen, observation: Observation): boolean {
  if (specimen.expected === NO_ROLE) return observation.outcome === AMBIGUOUS_OUTCOME;
  return observation.outcome === specimen.expected;
}

export function compareOutcome(
  specimen: Specimen,
  observation: Observation,
): OutcomeDivergence | undefined {
  if (outcomeMatches(specimen, observation)) return undefined;
  return {
    kind: 'outcome',
    subjectId: specimen.id,
    checkpoint: observation.checkpoint,
    expected: specimen.expected,
    actual: observation.outcome,
  };
}

/**
 * The guess check: when the candidate leaves a specimen ambiguous but offers
 * guesses, and the oracle names an outcome, that outcome must be among the
 * guesses. Otherwise a later change that narrows the guesses to one would
 * resolve the specimen to something wrong without any outcome divergence
 * changing first.
 */
export function isGuessCheckApplicable(specimen: Specimen, observation: Observation): boolean {
  return (
    specimen.expected !== NO_ROLE &&
    observation.outcome === AMBIGUOUS_OUTCOME &&
    observation.guesses.length > 0
  );
}

export function compareGuesses(
  specimen: Specimen,
  observation: Observation,
): GuessDivergence | undefined {
  if (!isGuessCheckApplicable(specimen, observation)) return undefined;
  if (observation.guesses.includes(specimen.expected)) return undefined;
  return {
    kind: 'guesses',
    subjectId: specimen.id,
    expected: specimen.expected,
    guesses: observation.guesses,
  };
}
