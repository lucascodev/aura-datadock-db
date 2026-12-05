import { l10n } from '../../domain/i18n/translation/l10n';
import type { DocumentDriverDescriptor } from '../../domain/driver/model/DocumentDriverDescriptor';
import { resolveMongoCredentials } from './resolveMongoCredentials';

export const mongodbDriver: DocumentDriverDescriptor = {
  dataModel: 'document',
  id: 'mongodb',
  label: 'MongoDB',
  monogram: 'Mg',
  note: () => l10n.t('Collections and mongosh queries'),
  category: 'document',
  defaultPort: 27017,
  connectionSchemes: ['mongodb'],
  isConnectionScopedToDatabase: true,
  // Collections have no fixed structure to change.
  capabilities: { rowEditing: true, structureEditing: false, clientCertificates: true },
  // A local server often runs without authentication.
  authentication: 'optional',
  docker: {
    // "mongo-express" is a web interface, not a database, so the image name must end right after "mongo".
    imagePatterns: [/(^|\/)mongo(:|$)/i, /(^|\/)mongodb(:|$)/i, /(^|\/)mongodb-community-server(:|$)/i],
    resolveCredentials: resolveMongoCredentials,
  },
};
