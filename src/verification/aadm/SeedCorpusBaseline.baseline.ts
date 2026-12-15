import { expect, it } from 'vitest';
import { baselineFromSummary, serializeBaseline } from '../core/Baseline';
import { formatReport } from '../core/Report';
import { verifySeedCorpus } from './SeedCorpusVerification';

/**
 * Rewrites verification/baseline.json and verification/report.md from a
 * fresh run. Not part of `npm test`: run `npm run verify:baseline` to record
 * an improvement, then commit both files in the same pull request. A baseline
 * that grows is an accepted regression and needs a reason in the PR.
 */
it('records the seed corpus baseline and report', async () => {
  const run = verifySeedCorpus();
  await expect(serializeBaseline(baselineFromSummary(run.summary))).toMatchFileSnapshot(
    '../../../verification/baseline.json',
  );
  await expect(formatReport('Seed corpus verification report', run)).toMatchFileSnapshot(
    '../../../verification/report.md',
  );
});
