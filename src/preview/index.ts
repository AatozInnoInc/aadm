import { BUILTIN_THEME_IDS } from '../domain/theme/ThemeId';
import { ThemeLibrary } from '../domain/theme/ThemeLibrary';
import { readRootVariables } from './RootVariableReader';
import { startPreview, type PreviewReport, type RunningPreview } from './PreviewSession';
import type { ThemeOverrideOptions } from './ThemeOverridePlan';

/**
 * Live preview entry point, built as one self-contained script
 * (`npm run build:preview`) to paste into DevTools or run as a bookmarklet.
 *
 * Running it once paints the page with Synthwave '84; running it again takes
 * the theme off. The console is this tool's only interface, so it reports
 * there directly rather than through a logger.
 */

interface PreviewHandle {
  readonly report: PreviewReport | null;
  run(options?: ThemeOverrideOptions): void;
  off(): void;
  /** The page's root variables as JSON, ready to send back as a verifier specimen. */
  specimen(): string;
}

declare global {
  interface Window {
    aadmPreview?: PreviewHandle;
  }
}

function createHandle(): PreviewHandle {
  let running: RunningPreview | null = null;

  const off = (): void => {
    if (running === null) return;
    running.stop();
    running = null;
    console.info('[AADM] Preview off.');
  };

  const run = (options: ThemeOverrideOptions = {}): void => {
    off();
    const theme = ThemeLibrary.createWithBuiltins().get(BUILTIN_THEME_IDS.Synthwave);
    if (theme === undefined) throw new Error('Synthwave theme missing from the built-in library');
    running = startPreview(theme, options);
    printReport(running.report);
  };

  return {
    get report() {
      return running?.report ?? null;
    },
    run,
    off,
    specimen: () => {
      // While the preview is on the page shows theme values, so use what was read before it went on.
      const variables = running?.report.siteVariables ?? readRootVariables().variables;
      return JSON.stringify(
        {
          site: location.hostname,
          prefersDark: matchMedia('(prefers-color-scheme: dark)').matches,
          rootClass: document.documentElement.className,
          rootTheme: document.documentElement.dataset['theme'] ?? null,
          variables: Object.fromEntries(variables),
        },
        null,
        2,
      );
    },
  };
}

function printReport(report: PreviewReport): void {
  const { plan } = report;
  console.groupCollapsed(
    `[AADM] ${plan.themeName} preview on: ${String(plan.overrides.length)} of ${String(report.siteVariables.size)} variables repainted`,
  );
  console.table(
    plan.overrides.map((o) => ({
      variable: o.variable,
      role: o.role,
      confidence: o.confidence,
      was: o.original,
      now: o.value,
    })),
  );
  console.table(
    plan.skipped.map((s) => ({
      variable: s.variable,
      reason: s.reason,
      role: s.role ?? '',
      value: s.original,
    })),
  );
  if (report.uncoveredRoles.length > 0)
    console.warn('[AADM] Roles with no site variable:', report.uncoveredRoles.join(', '));
  if (report.unreadableSheets > 0)
    console.warn(
      `[AADM] ${String(report.unreadableSheets)} stylesheet(s) could not be read; some variables may be missing.`,
    );
  console.info(
    '[AADM] Run aadmPreview.off() to remove, aadmPreview.run({ includeMedium: false }) for name matches only, copy(aadmPreview.specimen()) to copy the variables.',
  );
  console.groupEnd();
}

const existing = window.aadmPreview;
if (existing?.report != null) {
  existing.off();
} else {
  const handle = existing ?? createHandle();
  window.aadmPreview = handle;
  handle.run();
}
