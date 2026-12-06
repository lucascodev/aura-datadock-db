import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { HanaSession } from './HanaSession';

/** Opens a session for a connection: the real one uses hdb, a test passes one of its own. */
export type OpenHanaSession = (target: ConnectionTarget) => Promise<HanaSession>;
