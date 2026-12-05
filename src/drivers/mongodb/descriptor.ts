import type { DocumentDriverDescriptor } from '../../domain/driver/model/DocumentDriverDescriptor';
import { resolveMongoCredentials } from './resolveMongoCredentials';

export const mongodbDriver: DocumentDriverDescriptor = {
  dataModel: 'document',
  id: 'mongodb',
  label: 'MongoDB',
  monogram: 'Mg',
  category: 'document',
  defaultPort: 27017,
  connectionSchemes: ['mongodb'],
  isConnectionScopedToDatabase: true,
  // Editing documents comes with the mongosh language; collections have no structure to change.
  capabilities: { rowEditing: false, structureEditing: false, clientCertificates: true },
  // A local server often runs without authentication.
  authentication: 'optional',
  docker: {
    // "mongo-express" is a web interface, not a database, so the image name must end right after "mongo".
    imagePatterns: [/(^|\/)mongo(:|$)/i, /(^|\/)mongodb(:|$)/i, /(^|\/)mongodb-community-server(:|$)/i],
    resolveCredentials: resolveMongoCredentials,
  },
};
