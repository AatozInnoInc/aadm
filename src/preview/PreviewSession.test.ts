import { afterEach, describe, expect, it } from 'vitest';
import { AadmVariableRole } from '../domain/adaptation/AadmVariableRole';
import { BUILTIN_THEME_IDS } from '../domain/theme/ThemeId';
import { ThemeLibrary } from '../domain/theme/ThemeLibrary';
import { toPreviewCss } from './PreviewStylesheet';
import { startPreview } from './PreviewSession';
import { readRootVariables } from './RootVariableReader';

const synthwave = (() => {
  const theme = ThemeLibrary.createWithBuiltins().get(BUILTIN_THEME_IDS.Synthwave);
  if (theme === undefined) throw new Error('Synthwave missing');
  return theme;
})();

/** A shadcn-style page: bare HSL channels on :root, a dark override on .dark, one non-colour token. */
function mountShadcnLikePage(): void {
  document.head.innerHTML = `<style>
    :root { --background: 0 0% 100%; --foreground: 0 0% 3.9%; --border: 0 0% 89.8%; --radius: 0.5rem; }
    .dark { --background: 0 0% 3.9%; --foreground: 0 0% 98%; }
    @media (min-width: 0px) { :root { --destructive: 0 84.2% 60.2%; } }
    .card { --card-only: #ffffff; }
  </style>`;
  document.documentElement.className = 'dark';
}

afterEach(() => {
  document.head.innerHTML = '';
  document.documentElement.className = '';
  document.adoptedStyleSheets = [];
  document.documentElement.removeAttribute('style');
});

describe('readRootVariables', () => {
  it('finds variables on :root, on theme selectors that match the root, and inside media rules', () => {
    mountShadcnLikePage();
    const names = [...readRootVariables().variables.keys()];
    expect(names).toEqual([
      '--background',
      '--border',
      '--destructive',
      '--foreground',
      '--radius',
    ]);
  });

  it('reads the values the page is using now, so the dark override wins', () => {
    mountShadcnLikePage();
    expect(readRootVariables().variables.get('--background' as never)).toBe('0 0% 3.9%');
  });
});

describe('startPreview', () => {
  it('maps, repaints in the site shape, and can be removed', () => {
    mountShadcnLikePage();
    const preview = startPreview(synthwave);
    const byVariable = new Map(preview.report.plan.overrides.map((o) => [o.variable as string, o]));

    expect(byVariable.get('--background')).toMatchObject({
      role: AadmVariableRole.BgBase,
      value: '262.5 26.7% 17.6%',
    });
    expect(byVariable.get('--foreground')).toMatchObject({
      role: AadmVariableRole.TextPrimary,
      value: '0 0% 100%',
    });
    expect(byVariable.has('--radius')).toBe(false);
    expect(document.adoptedStyleSheets).toHaveLength(1);
    expect(preview.report.uncoveredRoles).toContain(AadmVariableRole.Warning);

    preview.stop();
    expect(document.adoptedStyleSheets).toHaveLength(0);
  });

  it('writes one important declaration per repainted variable', () => {
    mountShadcnLikePage();
    const preview = startPreview(synthwave);
    const css = toPreviewCss(preview.report.plan);
    expect(css.startsWith(':root {')).toBe(true);
    expect(css.match(/!important;/g)).toHaveLength(preview.report.plan.overrides.length);
    preview.stop();
  });
});
