import * as vscode from 'vscode';
import type { AiProviderKind } from '../../../../application/ai/model/AiProviderKind';
import { apiKeySecretName } from '../../../../application/ai/secrets/apiKeySecretName';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { DataDockContext } from '../model/DataDockContext';

// Asks for the key of an API provider, keeps it in the keychain and makes the provider the one in use.
export async function storeApiKey(context: DataDockContext, provider: AiProviderKind, label: string): Promise<boolean> {
  const key = await vscode.window.showInputBox({
    title: l10n.t('{0} API key', label),
    prompt: l10n.t('Stored in the operating system keychain through VS Code SecretStorage.'),
    password: true,
    ignoreFocusOut: true,
  });
  if (!key) {
    return false;
  }
  await context.secrets.store(apiKeySecretName(provider), key);
  await context.config().update('ai.provider', provider, vscode.ConfigurationTarget.Global);
  return true;
}
