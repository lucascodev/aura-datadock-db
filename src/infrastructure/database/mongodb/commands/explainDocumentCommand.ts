import { BSON, type Collection, type Document } from 'mongodb';
import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { DocumentOutcome } from '../model/DocumentOutcome';

const VERBOSITY = 'queryPlanner';
const PLAN_COLUMN = 'plan';

// The plan the server would choose, without running the query; "Open value" shows the JSON laid out.
export async function explainDocumentCommand(collection: Collection, command: DocumentCommand, signal: AbortSignal): Promise<DocumentOutcome> {
  let explanation: Document;
  if (command.op === 'find') {
    explanation = await collection.find(command.filter as Document, { projection: command.projection, sort: command.sort as Document, skip: command.skip, limit: command.limit, signal }).explain(VERBOSITY);
  } else if (command.op === 'aggregate') {
    explanation = await collection.aggregate(command.pipeline as Document[], { signal }).explain(VERBOSITY);
  } else {
    throw new Error(l10n.t('Only find() and aggregate() can show a plan.'));
  }
  const plan = (explanation.queryPlanner as Document | undefined) ?? explanation;
  return { columns: [PLAN_COLUMN], rows: [[BSON.EJSON.stringify(plan, undefined, 2, { relaxed: true })]], truncated: false };
}
