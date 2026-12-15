import { formatTally } from './Baseline';
import type { VerificationRun } from './Verifier';

/**
 * Reporting context: a read-only view over a run. The report is checked in
 * beside the baseline, so a pull request that changes results shows the
 * change in plain text.
 */
export function formatReport(title: string, run: VerificationRun): string {
  const { summary } = run;
  const lines = [
    `# ${title}`,
    '',
    `Corpus: ${summary.corpus}`,
    '',
    `- Outcome match rate: ${formatTally(summary.matchRate)}`,
    `- Guess check: ${formatTally(summary.guessCheck)}`,
    `- Clusters: ${String(summary.clusters.length)}, covering ${String(run.divergences.length)} divergences`,
    '',
    '## Match rate by checkpoint',
    '',
    '| Checkpoint | Matched |',
    '|---|---|',
    ...[...run.matchRateByCheckpoint.entries()].map(
      ([checkpoint, tally]) => `| ${checkpoint} | ${formatTally(tally)} |`,
    ),
    '',
    '## Clusters, largest first',
    '',
    '| Fingerprint | Count | Sample |',
    '|---|---|---|',
    ...summary.clusters.map(
      (cluster) =>
        `| \`${escapeTableCell(cluster.fingerprint)}\` | ${String(cluster.count)} | ${cluster.sampleSubjectId} |`,
    ),
  ];
  return `${lines.join('\n')}\n`;
}

/** Fingerprints use | as a separator, which a Markdown table would read as a cell boundary. */
function escapeTableCell(text: string): string {
  return text.replaceAll('|', '\\|');
}
