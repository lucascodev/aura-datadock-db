import { classifyParsedStatements } from '../../analysis/classification/classifyParsedStatements';
import type { QueryClassification } from '../../model/QueryClassification';
import { parseConsoleRequest } from '../parsing/parseConsoleRequest';
import { scanConsoleRequests } from '../statements/scanConsoleRequests';
import { classifyConsoleRequest } from './classifyConsoleRequest';

export function classifyConsole(text: string): QueryClassification {
  const texts = scanConsoleRequests(text).map((statement) => statement.text);
  return classifyParsedStatements(texts, (request) => classifyConsoleRequest(parseConsoleRequest(request)));
}
