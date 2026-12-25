// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import { refreshDiagnostics } from './diagnostics';
import { CsleCodeActionProvider } from './quickfix/codeActionProvider';
import { prewarmTreeSitterRuntime } from './utils/stringExtractor';
import { ensureOpenCC } from './utils/opencc';
import { registerScanCommands } from './commands/diagnosticAll';
import { scheduleAutoDiagnostic } from './commands/autoDiagnostic';
import { registerDictionary, onDidChangeDictionary } from './utils/dictionaryStore';
import { scanOpenedUris } from './scan/scanState';

const languages = ['css', 'dart', 'html', 'javascript', 'javascriptreact', 'json', 'jsonc', 'properties', 'vue', 'xml', 'yaml', 'php', 'python', 'typescript', 'typescriptreact'];

export async function activate(context: vscode.ExtensionContext) {
    await ensureOpenCC();
    await registerDictionary(context);

    const diagnosticCollection = vscode.languages.createDiagnosticCollection('cslediagnostic');
    context.subscriptions.push(diagnosticCollection);

    const perDocState = new Map<string, { running: boolean; requestedVersion: number; doc: vscode.TextDocument }>();

    function requestDiagnostics(doc: vscode.TextDocument) {
        if (!languages.includes(doc.languageId)) {return;}
        if (scanOpenedUris.has(doc.uri.toString())) {return;}

        const key = doc.uri.toString();
        const existing = perDocState.get(key);
        const state = existing ?? { running: false, requestedVersion: doc.version, doc };
        state.requestedVersion = doc.version;
        state.doc = doc;
        perDocState.set(key, state);

        if (state.running) {return;}

        void (async () => {
            state.running = true;
            try {
                while (true) {
                    const version = state.requestedVersion;
                    const currentDoc = state.doc;
                    await refreshDiagnostics(currentDoc, diagnosticCollection);
                    if (state.requestedVersion === version) {break;}
                }
            } finally {
                state.running = false;
            }
        })();
    }

    context.subscriptions.push(
        vscode.workspace.onDidOpenTextDocument(requestDiagnostics),
        vscode.workspace.onDidChangeTextDocument(e => requestDiagnostics(e.document)),
        onDidChangeDictionary(() => {
            vscode.workspace.textDocuments.forEach(requestDiagnostics);
        }),
        vscode.workspace.onDidChangeConfiguration(() => {
            vscode.workspace.textDocuments.forEach(requestDiagnostics);
        }),
        vscode.workspace.onDidCloseTextDocument(doc => {
            perDocState.delete(doc.uri.toString());
            diagnosticCollection.delete(doc.uri);
        })
    );

    context.subscriptions.push(
        vscode.languages.registerCodeActionsProvider(
            languages,
            new CsleCodeActionProvider(),
            { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
        )
    );

    const store = registerScanCommands(context);
    context.subscriptions.push(scheduleAutoDiagnostic(store));

    setTimeout(() => {
        void prewarmTreeSitterRuntime();
    }, 0);

    vscode.workspace.textDocuments.forEach(requestDiagnostics);
}

export function deactivate() { }
