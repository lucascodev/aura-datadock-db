import type { ContainerOrigin } from '../../../domain/connection/model/ContainerOrigin';
import { l10n } from '../../../domain/i18n/translation/l10n';
import type { PortPublishingHint } from '../model/PortPublishingHint';

const LOOPBACK_BINDING = '127.0.0.1';

export function describePortPublishing(containerName: string, origin: ContainerOrigin): PortPublishingHint {
  const mapping = `${LOOPBACK_BINDING}:${origin.privatePort}:${origin.privatePort}`;
  if (!origin.composeService) {
    return {
      message: l10n.t('{0} does not publish its database port. Recreate the container with this option, changing the first port if it is taken.', containerName),
      snippet: `-p ${mapping}`,
    };
  }
  return {
    message: l10n.t('{0} does not publish its database port. Add this to the service {1} of the compose file and run docker compose up -d again, changing the first port if it is taken.', containerName, origin.composeService),
    snippet: `services:\n  ${origin.composeService}:\n    ports:\n      - "${mapping}"\n`,
    composeFile: origin.composeFile,
  };
}
