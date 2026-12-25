import * as vscode from 'vscode';
import { registerDiagnostics } from './diagnostics/diagnosticController';
import { CsleCodeActionProvider } from './quickfix/codeActionProvider';
import { prewarmTreeSitterRuntime, supportedLanguages } from './extractors';
import { ensureOpenCC } from './conversion/opencc';
import { registerScanCommands } from './commands/diagnosticAll';
import { scheduleAutoDiagnostic } from './commands/autoDiagnostic';
import { registerDictionary } from './dictionary/dictionaryCommands';

export async function activate(context: vscode.ExtensionContext) {
    await ensureOpenCC();
    await registerDictionary(context);

    registerDiagnostics(context);

    context.subscriptions.push(
        vscode.languages.registerCodeActionsProvider(
            supportedLanguages,
            new CsleCodeActionProvider(),
            { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
        )
    );

    const store = registerScanCommands(context);
    context.subscriptions.push(scheduleAutoDiagnostic(store));

    setTimeout(() => {
        void prewarmTreeSitterRuntime();
    }, 0);
}

export function deactivate() { }
