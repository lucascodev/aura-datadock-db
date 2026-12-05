import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import { WRITING_PIPELINE_STAGES } from '../../../../domain/database/constants/writingPipelineStages';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { RiskVerdict } from '../../model/RiskVerdict';

const READ_OPERATIONS = new Set<DocumentCommand['op']>(['find', 'count', 'estimatedCount', 'distinct']);

function writingStage(command: Extract<DocumentCommand, { op: 'aggregate' }>): string | undefined {
  return WRITING_PIPELINE_STAGES.find((stage) => command.pipeline.some((step) => stage in step));
}

// The risk comes from the operation itself, which the parser already knows, not from keywords in the text.
export function classifyDocumentCommand(command: DocumentCommand): RiskVerdict {
  if (READ_OPERATIONS.has(command.op)) {
    return { risk: 'read' };
  }
  if (command.op === 'aggregate') {
    const stage = writingStage(command);
    return stage ? { risk: 'write', reason: l10n.t('{0} writes the result to a collection', stage) } : { risk: 'read' };
  }
  if (command.op === 'drop' || command.op === 'dropIndex') {
    return { risk: 'destructive', reason: l10n.t('{0} removes it from the database', command.op) };
  }
  if ((command.op === 'update' || command.op === 'delete') && command.multi && Object.keys(command.filter).length === 0) {
    return { risk: 'destructive', reason: l10n.t('{0} with an empty filter affects every document', command.op) };
  }
  return { risk: 'write' };
}
