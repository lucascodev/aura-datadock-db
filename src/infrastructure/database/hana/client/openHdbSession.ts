import { createClient } from 'hdb';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { CONNECT_TIMEOUT_MS } from '../../constants/connectTimeout';
import { MS_PER_SECOND } from '../../constants/msPerSecond';
import { toHanaClientOptions } from '../config/toHanaClientOptions';
import type { HanaSession } from '../model/HanaSession';
import { HdbSession } from './HdbSession';

// hdb has no timeout of its own for connecting, so a server that never answers is given up after the usual time.
export function openHdbSession(target: ConnectionTarget): Promise<HanaSession> {
  const client = createClient(toHanaClientOptions(target));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      client.close();
      reject(new Error(l10n.t('SAP HANA did not answer within {0} seconds.', CONNECT_TIMEOUT_MS / MS_PER_SECOND)));
    }, CONNECT_TIMEOUT_MS);
    client.connect((error) => {
      clearTimeout(timer);
      if (error) {
        reject(error);
        return;
      }
      resolve(new HdbSession(client));
    });
  });
}
