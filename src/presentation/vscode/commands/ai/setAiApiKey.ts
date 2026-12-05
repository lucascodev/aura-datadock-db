import * as vscode from 'vscode';
import { API_KEY_PROVIDERS } from '../../../../application/ai/constants/apiKeyProviders';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { AI_PROVIDER_LABELS } from '../../constants/aiProviderLabels';
import type { DataDockContext } from '../model/DataDockContext';
import { storeApiKey } from './storeApiKey';

export async function setAiApiKey(context: DataDockContext): Promise<void> {
  const picked = await vscode.window.showQuickPick(
    API_KEY_PROVIDERS.map((provider) => ({ label: AI_PROVIDER_LABELS[provider], provider })),
    { placeHolder: l10n.t('Which provider is this key for?') },
  );
  if (picked && (await storeApiKey(context, picked.provider, picked.label))) {
    vscode.window.showInformationMessage(l10n.t('{0} key saved and set as the AI provider.', picked.label));
  }
}
