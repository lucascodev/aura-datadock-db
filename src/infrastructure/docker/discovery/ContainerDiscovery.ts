import { isLocalHost } from '../../../application/connections/guidance/isLocalHost';
import type { ConnectionSource } from '../../../domain/connection/ports/ConnectionSource';
import type { ConnectionTarget } from '../../../domain/connection/model/ConnectionTarget';
import type { ContainerOrigin } from '../../../domain/connection/model/ContainerOrigin';
import { TLS_OFF } from '../../../domain/connection/constants/tlsOff';
import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';
import type { DockerContainerSummary } from '../model/DockerContainer';
import { detectDatabaseKind } from './detectDatabaseKind';
import type { DockerClient } from '../client/DockerClient';
import { parseEnv } from './parseEnv';
import { resolveCredentials } from './resolveCredentials';
import { resolvePublishedPort } from './resolvePublishedPort';

const COMPOSE_SERVICE_LABEL = 'com.docker.compose.service';
const COMPOSE_FILES_LABEL = 'com.docker.compose.project.config_files';

interface DatabaseContainer {
  readonly container: DockerContainerSummary;
  readonly kind: DriverId;
}

export class ContainerDiscovery implements ConnectionSource {
  readonly kind = 'docker';

  constructor(private readonly docker: DockerClient) {}

  async discover(): Promise<ConnectionTarget[]> {
    const containers = await this.docker.listRunningContainers();
    const databaseContainers = containers.flatMap(toDatabaseContainer);
    const targets = await Promise.all(databaseContainers.map((entry) => this.toConnectionTarget(entry)));
    return targets.sort((a, b) => a.name.localeCompare(b.name));
  }

  private async toConnectionTarget({ container, kind }: DatabaseContainer): Promise<ConnectionTarget> {
    const details = await this.docker.inspectContainer(container.Id);
    const credentials = resolveCredentials(kind, parseEnv(details.Config.Env), details.Config.Cmd ?? []);
    const driver = getDriver(kind);
    const privatePort = driver.docker?.containerPort ?? driver.defaultPort;
    const address = resolvePublishedPort(container.Ports, privatePort);
    const name = containerDisplayName(container);

    return {
      id: container.Id,
      key: `docker:${name}`,
      name,
      detail: container.Image,
      source: 'docker',
      kind,
      host: address?.host,
      port: address?.port,
      user: credentials.user,
      password: credentials.password,
      database: credentials.database,
      credentialSource: credentials.password === undefined ? 'missing' : 'container-env',
      credentialScope: this.docker.endpointLabel,
      isRemote: address !== undefined && !isLocalHost(address.host),
      isReadOnly: false,
      tls: credentials.tlsMode ? { mode: credentials.tlsMode } : TLS_OFF,
      container: describeOrigin(container, privatePort),
    };
  }
}

function toDatabaseContainer(container: DockerContainerSummary): DatabaseContainer[] {
  const kind = detectDatabaseKind(container.Image);
  return kind ? [{ container, kind }] : [];
}

function describeOrigin(container: DockerContainerSummary, privatePort: number): ContainerOrigin {
  const labels = container.Labels ?? {};
  const composeFile = labels[COMPOSE_FILES_LABEL]?.split(',')[0];
  return { privatePort, composeService: labels[COMPOSE_SERVICE_LABEL], composeFile: composeFile || undefined };
}

function containerDisplayName(container: DockerContainerSummary): string {
  const SHORT_ID_LENGTH = 12;
  return container.Names[0]?.replace(/^\//, '') ?? container.Id.slice(0, SHORT_ID_LENGTH);
}
