import type { Document } from 'mongodb';
import type { DocumentCommand } from '../../../../domain/database/model/DocumentCommand';

// A command after Extended JSON parsing: filters and sorts hold BSON values such as ObjectId and Date.
export type ParsedDocumentCommand = DocumentCommand & { readonly filter: Document; readonly sort?: Document };
