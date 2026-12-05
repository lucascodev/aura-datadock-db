import { classifyParsedStatements } from '../../analysis/classification/classifyParsedStatements';
import type { QueryClassification } from '../../model/QueryClassification';
import { parseMongoshStatement } from '../commands/parseMongoshStatement';
import { scanMongoshStatements } from '../statements/scanMongoshStatements';
import { classifyDocumentCommand } from './classifyDocumentCommand';

export function classifyMongosh(text: string): QueryClassification {
  const texts = scanMongoshStatements(text).map((statement) => statement.text);
  return classifyParsedStatements(texts, (statement) => classifyDocumentCommand(parseMongoshStatement(statement)));
}
