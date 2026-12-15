import { describe, expect, it } from 'vitest';
import { Checkpoint, NO_ROLE } from './Checkpoint';
import type { Observation } from './Observation';
import type { Corpus, Site } from './Specimen';
import { ambiguous, resolved, specimen } from './TestBuilders';
import { type CandidatePort, runVerification } from './Verifier';
import { formatReport } from './Report';

const site: Site = {
  id: 'site',
  tags: { mode: 'light' },
  specimens: [
    specimen('bg-base', 'site:--a'),
    specimen('text-primary', 'site:--b'),
    specimen('bg-sunken', 'site:--c'),
    specimen(NO_ROLE, 'site:--d'),
  ],
};
const corpus: Corpus = { version: 'test', sites: [site] };

function candidateReturning(observations: ReadonlyArray<Observation>): CandidatePort {
  return { observe: () => observations };
}

describe('runVerification', () => {
  const run = runVerification(
    corpus,
    candidateReturning([
      resolved('bg-base', Checkpoint.Alias, 'site:--a'),
      resolved('bg-base', Checkpoint.Alias, 'site:--b'),
      ambiguous(['border-default', 'border-subtle'], 'site:--c'),
      ambiguous(['bg-base'], 'site:--d'),
    ]),
  );

  it('tallies outcome matches and the guess check', () => {
    expect(run.summary.matchRate).toEqual({ passed: 2, checked: 4 });
    expect(run.summary.guessCheck).toEqual({ passed: 0, checked: 1 });
  });

  it('splits the match rate by the checkpoint that settled each specimen', () => {
    expect(run.matchRateByCheckpoint.get(Checkpoint.Alias)).toEqual({ passed: 1, checked: 2 });
    expect(run.matchRateByCheckpoint.get(Checkpoint.Ambiguous)).toEqual({ passed: 1, checked: 2 });
  });

  it('clusters outcome and guess divergences together', () => {
    expect(run.summary.clusters.map((cluster) => cluster.fingerprint)).toEqual([
      'C2|expected=text-primary|actual=bg-base',
      'C3-guesses|expected=bg-sunken|guesses=border-default+border-subtle',
      'C4|expected=bg-sunken|actual=ambiguous',
    ]);
  });

  it('includes divergences from site and standalone checks', () => {
    const withChecks = runVerification(corpus, candidateReturning(run.observations), {
      siteChecks: [
        {
          inspect: () => [
            { kind: 'sufficiency', subjectId: 'site', expected: false, actual: true },
          ],
        },
      ],
      standaloneChecks: [
        {
          inspect: () => [
            { kind: 'contrast', subjectId: 't', foreground: 'a', background: 'b', target: 3 },
          ],
        },
      ],
    });
    expect(withChecks.summary.clusters).toHaveLength(5);
  });

  it('renders a report with the match rate and ranked clusters', () => {
    const report = formatReport('Test run', run);
    expect(report).toContain('Outcome match rate: 2 of 4');
    expect(report).toContain('| C2 | 1 of 2 |');
    expect(report).toContain('`C4\\|expected=bg-sunken\\|actual=ambiguous`');
  });

  it('refuses a candidate that skips a specimen', () => {
    expect(() => runVerification(corpus, candidateReturning([]))).toThrow('no observation');
  });

  it('refuses a candidate that reports a specimen twice', () => {
    const twice = [
      resolved('bg-base', Checkpoint.Alias, 'site:--a'),
      resolved('bg-base', Checkpoint.Alias, 'site:--a'),
    ];
    expect(() => runVerification(corpus, candidateReturning(twice))).toThrow('two observations');
  });
});
