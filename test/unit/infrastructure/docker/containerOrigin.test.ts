import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DockerClient } from '../../../../src/infrastructure/docker/client/DockerClient';
import { ContainerDiscovery } from '../../../../src/infrastructure/docker/discovery/ContainerDiscovery';

const COMPOSE_LABELS = {
  'com.docker.compose.service': 'postgres',
  'com.docker.compose.project.config_files': '/stack/docker-compose.yml,/stack/override.yml',
};

const containers = [
  { Id: 'a', Names: ['/stack-postgres-1'], Image: 'postgres:16', Ports: [{ PrivatePort: 5432, Type: 'tcp' }], Labels: COMPOSE_LABELS },
  { Id: 'b', Names: ['/loose-mysql'], Image: 'mysql:8', Ports: [] },
];

function startFakeDocker(): Promise<Server> {
  const server = createServer((request, response) => {
    response.end(JSON.stringify(request.url === '/containers/json' ? containers : { Config: { Env: [] } }));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

describe('origin of a discovered container', () => {
  let docker: Server;

  beforeAll(async () => {
    docker = await startFakeDocker();
  });

  afterAll(() => {
    docker.close();
  });

  it('keeps the compose service, its first file and the private port of the database', async () => {
    const client = new DockerClient({ type: 'tcp', host: '127.0.0.1', port: (docker.address() as { port: number }).port });
    const targets = await new ContainerDiscovery(client).discover();
    expect(targets.find((target) => target.name === 'stack-postgres-1')?.container).toEqual({ privatePort: 5432, composeService: 'postgres', composeFile: '/stack/docker-compose.yml' });
    expect(targets.find((target) => target.name === 'loose-mysql')?.container).toEqual({ privatePort: 3306, composeService: undefined, composeFile: undefined });
  });
});
