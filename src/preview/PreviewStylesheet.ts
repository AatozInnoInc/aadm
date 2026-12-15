import type { ThemeOverridePlan } from './ThemeOverridePlan';

/**
 * Turns a plan into the stylesheet the preview injects.
 *
 * `!important` on the root lets the preview win over the site's own theme
 * selectors (`.dark`, `[data-theme]`) on the same element, whatever their
 * specificity.
 */
export function toPreviewCss(plan: ThemeOverridePlan): string {
  const declarations = plan.overrides.map((o) => `  ${o.variable}: ${o.value} !important;`);
  return `:root {\n${declarations.join('\n')}\n}\n`;
}

/** A preview stylesheet that is on the page and can be taken off again. */
export interface AppliedPreview {
  remove(): void;
}

/**
 * Puts the plan on the page.
 *
 * Uses a constructed stylesheet, which a page's Content-Security-Policy does
 * not block the way it can block an inline `<style>` element. Falls back to
 * the root element's own style when constructed sheets are not supported.
 */
export function applyPreview(plan: ThemeOverridePlan, doc: Document = document): AppliedPreview {
  const SheetConstructor = doc.defaultView?.CSSStyleSheet;
  if (SheetConstructor !== undefined && 'adoptedStyleSheets' in doc) {
    const sheet = new SheetConstructor();
    sheet.replaceSync(toPreviewCss(plan));
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
    return {
      remove: () => {
        doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((s) => s !== sheet);
      },
    };
  }

  const style = doc.documentElement.style;
  const previous = plan.overrides.map((o) => ({
    variable: o.variable,
    value: style.getPropertyValue(o.variable),
    priority: style.getPropertyPriority(o.variable),
  }));
  for (const o of plan.overrides) style.setProperty(o.variable, o.value, 'important');
  return {
    remove: () => {
      for (const p of previous) {
        if (p.value.length > 0) style.setProperty(p.variable, p.value, p.priority);
        else style.removeProperty(p.variable);
      }
    },
  };
}
