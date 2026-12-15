import { describe, expect, it } from 'vitest';
import {
  baselineFromSummary,
  describeGateResult,
  judgeAgainstBaseline,
  parseBaseline,
} from '../core/Baseline';
import baselineDocument from '../../../verification/baseline.json';
import { AadmVariableRole, libraryOf } from './AdapterTestBuilders';
import { verifySeedCorpus } from './SeedCorpusVerification';

/**
 * The merge gate. It fails when a change makes any cluster new or larger,
 * or lowers the match rate or the guess check, compared with the checked-in
 * baseline. It passes when results improve; run `npm run verify:baseline`
 * in the same pull request to lock the improvement in.
 */
describe('Seed corpus verification gate', () => {
  const baseline = parseBaseline(baselineDocument);

  it('makes no cluster new or larger than the baseline', () => {
    const result = judgeAgainstBaseline(baseline, verifySeedCorpus().summary);
    expect(result.passed, describeGateResult(result)).toBe(true);
  });

  it('runs every specimen of the corpus the baseline was recorded on', () => {
    const { summary } = verifySeedCorpus();
    expect(summary.corpus).toBe(baseline.corpus);
    expect(summary.matchRate.checked).toBe(baseline.matchRate.checked);
  });

  it('turns one deliberately wrong approval into exactly one new cluster and a failed gate', () => {
    const cleanRun = baselineFromSummary(verifySeedCorpus().summary);
    const wrongApproval = libraryOf([['--borderColor-default', AadmVariableRole.BorderSubtle]]);
    const result = judgeAgainstBaseline(
      cleanRun,
      verifySeedCorpus({ library: wrongApproval }).summary,
    );

    expect(result.passed).toBe(false);
    expect(result.regressions).toEqual([
      { fingerprint: 'C1|expected=border-default|actual=border-subtle', baseline: 0, current: 2 },
    ]);
  });
});
