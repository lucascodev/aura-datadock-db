import { TYPES, type Request } from 'tedious';
import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';

// Values arrive as text; SQL Server converts NVARCHAR to the type of the column it is compared with or stored in.
export function bindSqlServerParameters(request: Request, params: readonly CellValue[]): void {
  params.forEach((value, index) => request.addParameter(`p${index + 1}`, TYPES.NVarChar, value));
}
