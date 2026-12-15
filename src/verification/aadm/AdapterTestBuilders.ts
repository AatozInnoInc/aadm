import { AadmVariableRole } from '../../domain/adaptation/AadmVariableRole';
import { InferenceSource } from '../../domain/adaptation/InferenceSource';
import { MappingConfidence } from '../../domain/adaptation/MappingConfidence';
import { SharedMappingLibrary } from '../../domain/adaptation/SharedMappingLibrary';
import { toCSSVariableName } from '../../shared/primitives';
import { NO_ROLE } from '../core/Checkpoint';
import type { Site } from '../core/Specimen';
import { specimenId } from './SeedCorpus';

/** Builders shared by the AADM adapter tests. */
export function siteOf(
  variables: ReadonlyArray<readonly [variable: string, value: string, expected?: string]>,
  id = 'fixture',
): Site {
  return {
    id,
    tags: {},
    specimens: variables.map(([input, value, expected]) => ({
      id: specimenId(id, input),
      siteId: id,
      input,
      value,
      expected: expected ?? NO_ROLE,
    })),
  };
}

/** A library built the way the product builds it: through contribute(), one approval at a time. */
export function libraryOf(
  ...approvals: ReadonlyArray<ReadonlyArray<readonly [variable: string, role: AadmVariableRole]>>
): SharedMappingLibrary {
  return approvals.reduce(
    (library, approval) =>
      library.contribute(
        approval.map(([variable, role]) => ({
          siteVariable: toCSSVariableName(variable),
          aadmRole: role,
          confidence: MappingConfidence.Manual,
          inferredFrom: InferenceSource.UserGesture,
        })),
      ),
    SharedMappingLibrary.createEmpty(),
  );
}

export { AadmVariableRole };
