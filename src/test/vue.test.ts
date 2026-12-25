import * as assert from 'assert';
import * as vscode from 'vscode';
import { applyPreferredFixes, waitForDiagnosticsCount, withConfig } from './utils';
import { scanDocument } from '../scan/scanDocument';

suite('Vue 诊断测试', function () {
    this.timeout(30000);
    test('快速修复与扫描保持一致，保留绑定、插值和排除项', async () => {
        await withConfig({ excludeNamesByLanguage: { vue: 'id' } }, async () => {
            const content = [
                '<template><p id="简体" title="简体测试" :class="简体">简体测试{{ 简体 }}</p></template>',
                '<script setup lang="ts">const label: string = "简体测试";</script>',
                '<style scoped>.label::after{content:"简体测试";color:v-bind("简体")}</style>',
            ].join('\n');
            const doc = await vscode.workspace.openTextDocument({ language: 'vue', content });
            await vscode.window.showTextDocument(doc);
            const diagnostics = await waitForDiagnosticsCount(doc.uri, 4);
            assert.strictEqual(diagnostics.length, 4);
            const result = await scanDocument(doc);
            assert.deepStrictEqual(result?.findings.map(f => f.fixed), ['"簡體測試"', '簡體測試', '"簡體測試"', '"簡體測試"']);
            await applyPreferredFixes(doc, diagnostics);
            assert.strictEqual(doc.getText(), content.replaceAll('简体测试', '簡體測試'));
        });
    });
});
