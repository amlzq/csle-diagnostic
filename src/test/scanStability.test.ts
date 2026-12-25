import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { scanScope } from '../scan/scanWorkspace';
import { scanOpenedUris } from '../scan/scanState';
import { applyFindings } from '../scan/applyFindings';

suite('Workspace scan stability', function () {
    this.timeout(180000);

    test('cancel, restart and repeat across 1000 mixed files', async () => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'csle-repeat-'));
        const cts = new vscode.CancellationTokenSource();
        try {
            const samples = Object.entries({
                py: 's = "简体测试"', css: 'a{content:"简体测试"}', html: '<p>简体测试</p>',
                dart: 'var s = "简体测试";', php: '<?php $s = "简体测试";',
                ts: 'const s = "简体测试";', json: '{"s":"简体测试"}', yaml: 's: 简体测试',
                vue: '<template>简体测试</template>', xml: '<a>简体测试</a>',
            });
            const files = Array.from({ length: 1000 }, (_, i) => {
                const [ext, content] = samples[i % samples.length];
                const file = path.join(dir, i + '.' + ext);
                fs.writeFileSync(file, content);
                return vscode.Uri.file(file);
            });
            const messages: string[] = [];
            const partial = await scanScope([], { report({ message }) {
                messages.push(message!);
                if (messages.length === 5) {cts.cancel();}
            } }, cts.token, { files });
            assert.ok(partial.cancelled);
            assert.strictEqual(partial.scanned, 5);
            assert.deepStrictEqual(messages, [1, 2, 3, 4, 5].map(n => n + ' / 1000'));
            assert.strictEqual(scanOpenedUris.size, 0);

            const snapshot = async () => {
                const summary = await scanScope([], undefined, undefined, { files });
                assert.strictEqual(summary.failed, 0);
                assert.strictEqual(summary.scanned, files.length);
                assert.strictEqual(summary.files.length, files.length);
                assert.strictEqual(scanOpenedUris.size, 0);
                return summary.files.map(file => {
                    assert.strictEqual(file.findings.length, 1);
                    assert.ok(file.findings[0].fixed.includes('簡體測試'));
                    return [file.uri.fsPath, file.findings[0].fixed];
                });
            };
            const first = await snapshot();
            assert.deepStrictEqual(await snapshot(), first);
        } finally {
            cts.dispose();
            fs.rmSync(dir, { recursive: true, force: true });
        }
    });

    test('bulk apply skips overlapping and stale edits and uses unsaved content', async () => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'csle-bulk-'));
        try {
            const uri = vscode.Uri.file(path.join(dir, 'bulk.json'));
            fs.writeFileSync(uri.fsPath, JSON.stringify(Array(1000).fill('网络')));
            const first = await scanScope([uri]);
            const findings = first.files[0].findings;
            assert.strictEqual(findings.length, 1000);
            const result = await applyFindings([...findings, findings[0]]);
            assert.strictEqual(result.applied.length, 1000);
            assert.strictEqual(result.stale.length, 1);
            assert.strictEqual((await scanScope([uri])).files.length, 0);
            assert.strictEqual((await applyFindings(findings)).stale.length, 1000);
            assert.ok(fs.readFileSync(uri.fsPath, 'utf8').includes('网络'));
        } finally {
            fs.rmSync(dir, { recursive: true, force: true });
        }
    });
});
