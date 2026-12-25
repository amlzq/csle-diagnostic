import * as assert from 'assert';
import * as vscode from 'vscode';
import { scanDocument } from '../scan/scanDocument';
import { applyPreferredFixes, waitForDiagnosticsCount } from './utils';

suite('Interpolation safety', function () {
    this.timeout(30000);
    for (const [language, content] of [
        ['javascript', 'const a = `简体测试${fn("软件")}简体测试`;'],
        ['dart', 'var a = "简体测试${fn(\'软件\')}简体测试";'],
        ['php', '<?php $a = "简体测试{$用户[\'软件\']}简体测试";'],
        ['python', 'a = f"简体测试{fn(\'软件\')}简体测试"'],
        ['json', '{"title":"简体测试{软件}简体测试","id":"{{ 软件 }}"}'],
    ]) {
        test(language + ' converts only visible text', async () => {
            const doc = await vscode.workspace.openTextDocument({ language, content });
            await vscode.window.showTextDocument(doc);
            const count = language === 'json' ? 1 : 2;
            const diagnostics = await waitForDiagnosticsCount(doc.uri, count);
            assert.strictEqual(diagnostics.length, count);
            const result = await scanDocument(doc);
            assert.strictEqual(result?.findings.length, count);
            let scanned = content;
            for (const { range, fixed } of result!.findings.slice().reverse()) {
                scanned = scanned.slice(0, doc.offsetAt(range.start)) + fixed + scanned.slice(doc.offsetAt(range.end));
            }
            assert.strictEqual(scanned, content.replaceAll('简体测试', '簡體測試'));
            await applyPreferredFixes(doc, diagnostics);
            assert.strictEqual(doc.getText(), scanned);
        });
    }
});
