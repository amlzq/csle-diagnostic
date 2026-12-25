import * as assert from 'assert';
import * as vscode from 'vscode';
import { waitForDiagnosticsCount, applyPreferredFixes } from './utils';
import { scanDocument } from '../scan/scanDocument';

suite('Resource diagnostics', function () {
    this.timeout(30000);
    for (const [language, content] of [
        ['yaml', '简体: "简体测试" # 简体注释'],
        ['properties', '! 简体注释\n简体=简体测试'],
    ]) {
        test(language + ' preserves keys and comments', async () => {
            const doc = await vscode.workspace.openTextDocument({ language, content });
            await vscode.window.showTextDocument(doc);
            const diagnostics = await waitForDiagnosticsCount(doc.uri, 1);
            assert.strictEqual(diagnostics.length, 1);
            const result = await scanDocument(doc);
            assert.deepStrictEqual(result?.findings.map(f => f.fixed), ['簡體測試']);
            await applyPreferredFixes(doc, diagnostics);
            assert.strictEqual(doc.getText(), content.replace('简体测试', '簡體測試'));
        });
    }
});
