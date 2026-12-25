import * as assert from 'assert';
import * as vscode from 'vscode';
import { DiagnosticController } from '../diagnostics/diagnosticController';

suite('Diagnostic scheduling', () => {
    test('coalesces requests without a version change and drops obsolete results', async () => {
        const doc = await vscode.workspace.openTextDocument({ language: 'json', content: '{}' });
        const collection = vscode.languages.createDiagnosticCollection('csle-scheduling');
        let calls = 0;
        const controller = new DiagnosticController(collection, async () => {
            assert.strictEqual(collection.get(doc.uri)?.length ?? 0, 0);
            return [new vscode.Diagnostic(new vscode.Range(0, 0, 0, 1), String(++calls))];
        });
        try {
            await Promise.all([controller.request(doc), controller.request(doc), controller.request(doc)]);
            assert.strictEqual(collection.get(doc.uri)?.[0]?.message, '2');
            assert.strictEqual(calls, 2);
        } finally {controller.dispose();}
    });

    test('closing a document invalidates pending diagnostics', async () => {
        const doc = await vscode.workspace.openTextDocument({ language: 'json', content: '[]' });
        const collection = vscode.languages.createDiagnosticCollection('csle-close');
        const controller = new DiagnosticController(collection, async () => [
            new vscode.Diagnostic(new vscode.Range(0, 0, 0, 1), 'obsolete')
        ]);
        try {
            const work = controller.request(doc);
            controller.close(doc);
            await work;
            assert.strictEqual(collection.get(doc.uri)?.length ?? 0, 0);
        } finally {controller.dispose();}
    });
});
