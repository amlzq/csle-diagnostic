import * as vscode from 'vscode';
import { onDidChangeDictionary } from '../dictionary/dictionaryStore';
import { supportedLanguages } from '../extractors';
import { scanOpenedUris } from '../scan/scanState';
import { computeDiagnostics } from './diagnostics';

const settings = ['checkGlyph', 'convertGlyph', 'checkLiteralExpression', 'checkDocComment',
    'excludeNames', 'excludeNamesByLanguage'];

// Document versions do not change when a dictionary or configuration changes.
// Coalesce requests while a scan is running and publish only the newest result.
export class DiagnosticController {
    private readonly active = new Map<vscode.TextDocument, { dirty: boolean }>();

    constructor(
        private readonly collection: vscode.DiagnosticCollection,
        private readonly compute = computeDiagnostics
    ) {}

    async request(doc: vscode.TextDocument): Promise<void> {
        if (doc.isClosed || !supportedLanguages.includes(doc.languageId)) {return;}
        const pending = this.active.get(doc);
        if (pending) {
            pending.dirty = true;
            return;
        }
        const state = { dirty: false };
        this.active.set(doc, state);
        try {
            do {
                state.dirty = false;
                const version = doc.version;
                try {
                    const diagnostics = await this.compute(doc);
                    if (this.active.get(doc) !== state || doc.isClosed) {return;}
                    if (!state.dirty && doc.version === version) {
                        this.collection.set(doc.uri, diagnostics);
                    }
                } catch (error) {
                    console.error('CSLE diagnostic failed', error);
                }
            } while (state.dirty && this.active.get(doc) === state);
        } finally {
            if (this.active.get(doc) === state) {this.active.delete(doc);}
        }
    }

    close(doc: vscode.TextDocument) {
        this.active.delete(doc);
        this.collection.delete(doc.uri);
    }

    dispose() {
        this.active.clear();
        this.collection.dispose();
    }
}

export function registerDiagnostics(context: vscode.ExtensionContext) {
    const controller = new DiagnosticController(vscode.languages.createDiagnosticCollection('cslediagnostic'));
    const request = (doc: vscode.TextDocument) => {void controller.request(doc);};
    const opened = (doc: vscode.TextDocument) => {
        if (!scanOpenedUris.has(doc.uri.toString())) {request(doc);}
    };
    context.subscriptions.push(
        controller,
        vscode.workspace.onDidOpenTextDocument(opened),
        vscode.workspace.onDidChangeTextDocument(e => request(e.document)),
        vscode.workspace.onDidCloseTextDocument(doc => controller.close(doc)),
        onDidChangeDictionary(() => vscode.workspace.textDocuments.forEach(opened)),
        vscode.workspace.onDidChangeConfiguration(event => {
            if (!event.affectsConfiguration('cslediagnostic')) {return;}
            for (const doc of vscode.workspace.textDocuments) {
                if (settings.some(key => event.affectsConfiguration('cslediagnostic.' + key, doc.uri))) {
                    opened(doc);
                }
            }
        })
    );
    vscode.workspace.textDocuments.forEach(opened);
}
