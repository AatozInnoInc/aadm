import type { ISharedMappingLibrary } from '../../domain/adaptation/ISharedMappingLibrary';
import type { ThemeDefinition } from '../../domain/theme/ThemeDefinition';
import { BUILTIN_THEME_IDS } from '../../domain/theme/ThemeId';
import { ThemeLibrary } from '../../domain/theme/ThemeLibrary';
import type { Corpus } from '../core/Specimen';
import { runVerification, type VerificationRun } from '../core/Verifier';
import seedCorpusDocument from '../../../verification/corpus/seed-v2.json';
import { AadmCandidate } from './AadmCandidate';
import { parseSeedCorpus } from './SeedCorpus';
import { SufficiencyCheck } from './SufficiencyCheck';
import { ThemeContrastCheck, UnreadableOutputCheck } from './ThemedOutputCheck';

/**
 * Composition root for the Phase 1 slice: the seed corpus, the real
 * AutoMapper as candidate, and checkpoints C1 to C6 painted with the only
 * fully specified theme, Synthwave '84.
 */
export interface SeedCorpusOptions {
  /** A shared mapping library to run with. The approved baseline runs without one. */
  readonly library?: ISharedMappingLibrary;
}

export function loadSeedCorpus(): Corpus {
  return parseSeedCorpus(seedCorpusDocument);
}

export function referenceTheme(): ThemeDefinition {
  const theme = ThemeLibrary.createWithBuiltins().get(BUILTIN_THEME_IDS.Synthwave);
  if (theme === undefined) throw new Error("Synthwave '84 is missing from the built-in themes");
  return theme;
}

export function verifySeedCorpus(options: SeedCorpusOptions = {}): VerificationRun {
  const candidate = new AadmCandidate(undefined, options.library);
  const theme = referenceTheme();
  return runVerification(loadSeedCorpus(), candidate, {
    siteChecks: [new SufficiencyCheck(candidate), new UnreadableOutputCheck(theme)],
    standaloneChecks: [new ThemeContrastCheck(theme)],
  });
}
