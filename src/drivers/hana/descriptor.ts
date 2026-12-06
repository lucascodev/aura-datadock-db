import { l10n } from '../../domain/i18n/translation/l10n';
import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { fullCapabilities } from '../standard/fullCapabilities';
import { hanaDialect } from './hanaDialect';
import { resolveHanaCredentials } from './resolveHanaCredentials';

// Schemas are the namespaces, with the schema of the user first. HANA Cloud answers on port 443 over TLS; an
// on-premise system on the SQL port of its tenant database, or on the port of its system database with the tenant
// named in the database field.
export const hanaDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'hana',
  label: 'SAP HANA',
  monogram: 'Ha',
  note: () => l10n.t('In-memory database of SAP, on premise and in the cloud'),
  category: 'relational',
  defaultPort: 443,
  databaseField: {
    label: () => l10n.t('Tenant database'),
    hint: () => l10n.t('Optional. Needed only when the port is the one of the system database, which then finds the tenant by its name.'),
  },
  connectionSchemes: ['hana', 'sap'],
  dialect: hanaDialect,
  capabilities: fullCapabilities,
  authentication: 'password',
  isPreview: true,
  docker: {
    imagePatterns: [/(^|\/)hanaexpress(:|$)/i],
    // The SQL port of the tenant database HXE.
    containerPort: 39041,
    resolveCredentials: resolveHanaCredentials,
  },
};
