import * as vscode from 'vscode';
import { API_KEY_PROVIDERS } from '../../../../application/ai/constants/apiKeyProviders';
import { CLI_PROVIDERS } from '../../../../application/ai/constants/cliProviders';
import type { AiProviderKind } from '../../../../application/ai/model/AiProviderKind';
import { apiKeySecretName } from '../../../../application/ai/secrets/apiKeySecretName';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { AI_PROVIDER_LABELS } from '../../constants/aiProviderLabels';
import type { DataDockContext } from '../model/DataDockContext';
import { storeApiKey } from './storeApiKey';

interface ProviderChoice extends vscode.QuickPickItem {
  readonly provider?: AiProviderKind;
}

function toChoice(provider: AiProviderKind, description: string, current: string | undefined): ProviderChoice {
  return { label: AI_PROVIDER_LABELS[provider], description: provider === current ? l10n.t('{0} · in use', description) : description, provider };
}

// What this machine offers right now: installed tools, Ollama, the models of VS Code, and the APIs a key opens.
async function listChoices(context: DataDockContext, current: string | undefined): Promise<ProviderChoice[]> {
  const local = await Promise.all([...CLI_PROVIDERS, 'ollama' as const].map(async (provider) => ((await context.aiTools.isInstalled(provider)) ? provider : undefined)));
  const hasVsCodeModels = (await vscode.lm.selectChatModels({})).length > 0;
  const installed = local.filter((provider): provider is AiProviderKind => provider !== undefined);
  return [
    { label: l10n.t('Installed on this machine'), kind: vscode.QuickPickItemKind.Separator },
    ...installed.map((provider) => toChoice(provider, provider === 'ollama' ? l10n.t('Local models') : l10n.t('Command line tool, with the account it is signed in with'), current)),
    ...(hasVsCodeModels ? [toChoice('vscode', l10n.t('Language models of VS Code'), current)] : []),
    { label: l10n.t('API key'), kind: vscode.QuickPickItemKind.Separator },
    ...API_KEY_PROVIDERS.map((provider) => toChoice(provider, l10n.t('Paste a key; it is kept in the keychain'), current)),
  ];
}

// The provider in use starts selected, so Enter keeps it.
async function pickChoice(choices: Promise<ProviderChoice[]>, current: string | undefined): Promise<ProviderChoice | undefined> {
  const quickPick = vscode.window.createQuickPick<ProviderChoice>();
  quickPick.title = l10n.t('How should the AI write queries?');
  quickPick.placeholder = l10n.t('Claude Code, Codex and Gemini CLI show up here when installed, the Codex app included; Ollama when it runs.');
  quickPick.ignoreFocusOut = true;
  quickPick.busy = true;
  quickPick.show();
  quickPick.items = await choices;
  quickPick.activeItems = quickPick.items.filter((item) => item.provider !== undefined && item.provider === current);
  quickPick.busy = false;
  const picked = await new Promise<ProviderChoice | undefined>((resolve) => {
    quickPick.onDidAccept(() => resolve(quickPick.selectedItems[0]));
    quickPick.onDidHide(() => resolve(undefined));
  });
  quickPick.dispose();
  return picked;
}

// Lets the user pick where queries are written and keeps the choice; tells whether one was made. An API whose key is
// already kept needs no key again.
export async function chooseAiProvider(context: DataDockContext): Promise<boolean> {
  const current = context.config().inspect<string>('ai.provider')?.globalValue;
  const picked = await pickChoice(listChoices(context, current), current);
  if (!picked?.provider) {
    return false;
  }
  if (API_KEY_PROVIDERS.includes(picked.provider) && !(await context.secrets.get(apiKeySecretName(picked.provider)))) {
    return storeApiKey(context, picked.provider, picked.label);
  }
  await context.config().update('ai.provider', picked.provider, vscode.ConfigurationTarget.Global);
  return true;
}
