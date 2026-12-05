import type { ClientSession, Collection } from 'mongodb';
import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';
import type { CommandOptions } from '../model/CommandOptions';
import type { DocumentOutcome } from '../model/DocumentOutcome';
import { runReadCommand } from './runReadCommand';
import { runWriteCommand } from './runWriteCommand';

type ReadCommand = Parameters<typeof runReadCommand>[1];

const READ_OPERATIONS = new Set<DocumentCommand['op']>(['find', 'aggregate', 'count', 'estimatedCount', 'distinct']);

function isRead(command: DocumentCommand): command is ReadCommand {
  return READ_OPERATIONS.has(command.op);
}

export function executeDocumentCommand(collection: Collection, command: DocumentCommand, options: CommandOptions, session?: ClientSession): Promise<DocumentOutcome> {
  if (isRead(command)) {
    return runReadCommand(collection, command, options);
  }
  return runWriteCommand(collection, command, session);
}
