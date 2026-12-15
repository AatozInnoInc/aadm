import { toCSSVariableName, type CSSVariableName } from '../shared/primitives';

export interface RootVariableReading {
  /** Every custom property that applies to the root element, with its computed value. */
  readonly variables: ReadonlyMap<CSSVariableName, string>;
  /** Stylesheets whose rules could not be read (cross-origin without CORS). Their variables may be missing. */
  readonly unreadableSheets: number;
}

/**
 * Tier A: reads the CSS custom properties that apply to the root element.
 *
 * Names come from two places, because neither is complete on its own: the
 * computed style's own list (Chrome includes custom properties there) and
 * every readable style rule whose selector matches the root element, which
 * catches theme selectors such as `.dark` or `[data-theme="dark"]` as well
 * as `:root`. Values always come from the computed style, so they are the
 * ones the page is painting with right now.
 */
export function readRootVariables(doc: Document = document): RootVariableReading {
  const root = doc.documentElement;
  const computed = doc.defaultView?.getComputedStyle(root);
  if (computed === undefined) return { variables: new Map(), unreadableSheets: 0 };

  const names = new Set<string>();
  for (let i = 0; i < computed.length; i++) {
    const name = computed.item(i);
    if (name.startsWith('--')) names.add(name);
  }

  let unreadableSheets = 0;
  for (const sheet of Array.from(doc.styleSheets)) {
    const rules = readRules(sheet);
    if (rules === null) {
      unreadableSheets++;
      continue;
    }
    collectRootDeclarations(rules, root, names);
  }

  const variables = new Map<CSSVariableName, string>();
  for (const name of [...names].sort()) {
    const value = computed.getPropertyValue(name).trim();
    if (value.length > 0) variables.set(toCSSVariableName(name), value);
  }
  return { variables, unreadableSheets };
}

function readRules(sheet: CSSStyleSheet): CSSRuleList | null {
  try {
    return sheet.cssRules;
  } catch (error) {
    // Cross-origin sheets throw SecurityError on cssRules; that is expected and counted.
    if (error instanceof DOMException) return null;
    throw error;
  }
}

function collectRootDeclarations(rules: CSSRuleList, root: Element, names: Set<string>): void {
  for (const rule of Array.from(rules)) {
    if (isStyleRule(rule)) {
      if (matchesRoot(root, rule.selectorText)) {
        for (let i = 0; i < rule.style.length; i++) {
          const name = rule.style.item(i);
          if (name.startsWith('--')) names.add(name);
        }
      }
    }
    // Media, supports, layer and container rules hold nested rules.
    if ('cssRules' in rule && rule.cssRules instanceof Object) {
      collectRootDeclarations(rule.cssRules as CSSRuleList, root, names);
    }
  }
}

function isStyleRule(rule: CSSRule): rule is CSSStyleRule {
  return 'selectorText' in rule && 'style' in rule;
}

function matchesRoot(root: Element, selectorText: string): boolean {
  try {
    return root.matches(selectorText);
  } catch (error) {
    // Selectors the engine cannot parse (vendor pseudo-classes) simply do not match.
    if (error instanceof DOMException) return false;
    throw error;
  }
}
