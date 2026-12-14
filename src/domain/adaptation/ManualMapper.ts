import { AadmVariableRole } from './AadmVariableRole';
import type { AmbiguousMapping } from './AmbiguousMapping';
import { InferenceSource } from './InferenceSource';
import { MappingConfidence } from './MappingConfidence';
import type { NodeInspectionContext } from './NodeInspectionContext';
import type { VariableMapping } from './VariableMapping';

/**
 * Maps a CSS property name to the AadmVariableRoles it is known to control.
 * Used to narrow the ambiguous candidate set via CSS-property context.
 *
 * Keys are lowercased property names. Order within each array is not
 * significant, only set membership matters.
 * 
 * TODO: We are NOT covering BOX-SHADOWS
 */
const CSS_PROPERTY_ROLE_HINTS: ReadonlyMap<string, ReadonlyArray<AadmVariableRole>> = new Map([
  ['background-color', [AadmVariableRole.BgBase, AadmVariableRole.BgElevated, AadmVariableRole.BgSunken, AadmVariableRole.BgOverlay]],
  ['background',       [AadmVariableRole.BgBase, AadmVariableRole.BgElevated, AadmVariableRole.BgSunken, AadmVariableRole.BgOverlay]],
  ['color',            [AadmVariableRole.TextPrimary, AadmVariableRole.TextSecondary, AadmVariableRole.TextAccent, AadmVariableRole.TextInverse]],
  ['border-color',     [AadmVariableRole.BorderDefault, AadmVariableRole.BorderSubtle]],
  ['border-top-color', [AadmVariableRole.BorderDefault, AadmVariableRole.BorderSubtle]],
  ['border-right-color', [AadmVariableRole.BorderDefault, AadmVariableRole.BorderSubtle]],
  ['border-bottom-color', [AadmVariableRole.BorderDefault, AadmVariableRole.BorderSubtle]],
  ['border-left-color', [AadmVariableRole.BorderDefault, AadmVariableRole.BorderSubtle]],
  ['outline-color',    [AadmVariableRole.AccentPrimary]],
  ['caret-color',      [AadmVariableRole.AccentPrimary]],
  ['text-decoration-color', [AadmVariableRole.TextAccent]],
  ['box-shadow',       [AadmVariableRole.AccentPrimary, AadmVariableRole.AccentGlow]],
  ['fill',             [AadmVariableRole.TextPrimary, AadmVariableRole.AccentPrimary, AadmVariableRole.TextAccent]],
  ['stroke',           [AadmVariableRole.TextPrimary, AadmVariableRole.AccentPrimary, AadmVariableRole.BorderDefault]],
]);

/**
 * Secondary disambiguation: when a background-color variable is used on a
 * known form element, narrow to BgSunken.
 */
const ELEMENT_BG_OVERRIDES: ReadonlyMap<string, AadmVariableRole> = new Map([
  ['input',    AadmVariableRole.BgSunken],
  ['textarea', AadmVariableRole.BgSunken],
  ['select',   AadmVariableRole.BgSunken],
]);

/** Background-controlling properties. Used with element tag overrides. */
const BG_PROPERTIES = new Set(['background-color', 'background']);

export interface IManualMapper {
  /**
   * Attempts to infer the role from CSS property context after the user clicks
   * an element. Returns a VariableMapping at MappingConfidence.Inferred if the
   * intersection of candidateRoles and the property's known roles produces
   * exactly one result. Returns null if the intersection is zero or multiple
   * (caller should fall through to resolveByGesture).
   */
  resolveByInspection(
    ambiguous: AmbiguousMapping,
    context: NodeInspectionContext,
  ): VariableMapping | null;

  /**
   * Records an explicit role assignment from the user via the swatch control.
   * Always succeeds. The user's choice is the final authority.
   * The role need not be in ambiguous.candidateRoles; the user may pick any role.
   */
  resolveByGesture(ambiguous: AmbiguousMapping, role: AadmVariableRole): VariableMapping;
}

/**
 * ManualMapper: click-driven resolution of ambiguous variable mappings.
 *
 * Complements the AutoMapper: takes AmbiguousMapping entries that the
 * automated passes could not resolve and resolves them either by inferring
 * the role from the CSS property context of a clicked element (Inferred) or
 * by recording the user's explicit swatch selection (Manual).
 */
export class ManualMapper implements IManualMapper {
  resolveByInspection(
    ambiguous: AmbiguousMapping,
    context: NodeInspectionContext,
  ): VariableMapping | null {
    const property = context.cssProperty.toLowerCase();
    const propertyHints = CSS_PROPERTY_ROLE_HINTS.get(property);
    if (propertyHints === undefined)
      return null;

    const candidateSet = new Set(ambiguous.candidateRoles);

    // Element-tag override: on form inputs, a background-color variable is
    // almost certainly BgSunken. Apply before the general intersection so this
    // more specific signal takes priority.
    if (BG_PROPERTIES.has(property)) {
      const override = ELEMENT_BG_OVERRIDES.get(context.elementTag.toLowerCase());
      if (override !== undefined && candidateSet.has(override)) {
        return {
          siteVariable: ambiguous.siteVariable,
          aadmRole: override,
          confidence: MappingConfidence.Inferred,
          inferredFrom: InferenceSource.NodeInspection,
        };
      }
    }

    // General intersection: candidate roles ∩ property hints.
    const intersection = propertyHints.filter((role) => candidateSet.has(role));
    if (intersection.length !== 1)
      return null;

    const role = intersection[0];
    if (role === undefined)
      return null;

    return {
      siteVariable: ambiguous.siteVariable,
      aadmRole: role,
      confidence: MappingConfidence.Inferred,
      inferredFrom: InferenceSource.NodeInspection,
    };
  }

  resolveByGesture(ambiguous: AmbiguousMapping, role: AadmVariableRole): VariableMapping {
    return {
      siteVariable: ambiguous.siteVariable,
      aadmRole: role,
      confidence: MappingConfidence.Manual,
      inferredFrom: InferenceSource.UserGesture,
    };
  }
}
