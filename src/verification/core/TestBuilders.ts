import { AMBIGUOUS_OUTCOME, Checkpoint } from './Checkpoint';
import type { Observation } from './Observation';
import type { Specimen } from './Specimen';

/** Builders shared by the verification core tests. */
export function specimen(expected: string, id = 'site:--var'): Specimen {
  return { id, siteId: 'site', input: '--var', value: '#000000', expected };
}

export function resolved(
  outcome: string,
  checkpoint = Checkpoint.Alias,
  specimenId = 'site:--var',
): Observation {
  return { specimenId, checkpoint, outcome, guesses: [] };
}

export function ambiguous(guesses: ReadonlyArray<string>, specimenId = 'site:--var'): Observation {
  return { specimenId, checkpoint: Checkpoint.Ambiguous, outcome: AMBIGUOUS_OUTCOME, guesses };
}
