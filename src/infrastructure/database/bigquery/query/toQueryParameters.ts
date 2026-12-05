import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';

interface QueryParameter {
  readonly parameterType: { readonly type: string };
  readonly parameterValue: { readonly value?: string };
}

const TEXT_TYPE = 'STRING';

// Values go as text: the statements of the table screen cast each one to the type of its column, as GoogleSQL
// compares only equal types. A null has no value.
export function toQueryParameters(params: readonly CellValue[]): QueryParameter[] {
  return params.map((value) => ({ parameterType: { type: TEXT_TYPE }, parameterValue: value === null ? {} : { value } }));
}
