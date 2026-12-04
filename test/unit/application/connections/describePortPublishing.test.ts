import { describe, expect, it } from 'vitest';
import { describePortPublishing } from '../../../../src/application/connections/guidance/describePortPublishing';

describe('how to publish the port of a container', () => {
  it('gives a compose snippet for the service, bound to the loopback address', () => {
    const hint = describePortPublishing('stack-postgres-1', { privatePort: 5432, composeService: 'postgres', composeFile: '/stack/docker-compose.yml' });
    expect(hint.snippet).toBe('services:\n  postgres:\n    ports:\n      - "127.0.0.1:5432:5432"\n');
    expect(hint.message).toContain('postgres');
    expect(hint.composeFile).toBe('/stack/docker-compose.yml');
  });

  it('gives the docker run option when the container is not from compose', () => {
    const hint = describePortPublishing('loose-mysql', { privatePort: 3306 });
    expect(hint.snippet).toBe('-p 127.0.0.1:3306:3306');
    expect(hint.composeFile).toBeUndefined();
  });
});
