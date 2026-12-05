import * as vscode from 'vscode';
import type { AiProvider } from '../../../../application/ai/ports/AiProvider';
import { buildQueryPrompt } from '../../../../application/ai/prompts/buildQueryPrompt';
import { extractSql } from '../../../../application/ai/prompts/extractSql';
import { describeQueryLanguage } from '../../../../application/query/language/describeQueryLanguage';
import { describeSchema } from '../../../../application/schema/loading/describeSchema';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { DataDockContext } from '../model/DataDockContext';
import { openBoundDocument } from '../query/editor/openBoundDocument';
import { resolveConnection } from '../registry/resolveConnection';
import { chooseAiProvider } from './chooseAiProvider';

const MAX_SCHEMA_TABLES = 80;

// The first time, the user picks where queries are written: an installed tool, Ollama, Copilot or an API key.
async function hasProvider(context: DataDockContext): Promise<boolean> {
  return context.config().inspect<string>('ai.provider')?.globalValue !== undefined || chooseAiProvider(context);
}

function askQuestion(target: ConnectionTarget): Thenable<string | undefined> {
  return vscode.window.showInputBox({
    title: l10n.t('Generate a query for {0}', target.name),
    prompt: l10n.t('Describe what you need, for example: customers with more than 3 paid orders this month'),
    ignoreFocusOut: true,
  });
}

function requestQuery(context: DataDockContext, provider: AiProvider, target: ConnectionTarget, question: string): Thenable<string> {
  return vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: l10n.t('Asking {0}', provider.label), cancellable: true }, async (_progress, token) => {
    const abort = new AbortController();
    token.onCancellationRequested(() => abort.abort());
    const adapter = await context.connections.getAdapter(target.id);
    const schema = await describeSchema(adapter, { maxTables: MAX_SCHEMA_TABLES });
    context.output.info(`[ai] ${provider.label} generating a query for ${target.name}`);
    const answer = await provider.complete({ ...buildQueryPrompt(target.kind, schema, question), signal: abort.signal });
    context.output.info(`[ai] ${provider.label} answered with ${answer.length} characters`);
    return extractSql(answer);
  });
}

// An empty answer opens nothing; the user can try again or pick another provider.
async function reportEmptyAnswer(context: DataDockContext, provider: AiProvider): Promise<void> {
  const choose = l10n.t('Choose AI Provider');
  if ((await vscode.window.showWarningMessage(l10n.t('{0} answered with no query. Try again, or choose another AI provider.', provider.label), choose)) === choose) {
    await chooseAiProvider(context);
  }
}

export async function generateSql(context: DataDockContext): Promise<void> {
  const target = await resolveConnection(context);
  if (!target || !(await hasProvider(context))) {
    return;
  }
  const question = await askQuestion(target);
  if (!question) {
    return;
  }
  try {
    const provider = await context.createAiProvider();
    const query = await requestQuery(context, provider, target, question);
    if (!query) {
      await reportEmptyAnswer(context, provider);
      return;
    }
    const { lineComment } = describeQueryLanguage(target.kind);
    await openBoundDocument(context, target, `${lineComment} ${l10n.t('{0} · AI: {1}', target.name, question)}\n${lineComment} ${l10n.t('Review before running')}\n${query}\n`);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return;
    }
    vscode.window.showErrorMessage(l10n.t('AI request failed: {0}', error instanceof Error ? error.message : String(error)));
  }
}
