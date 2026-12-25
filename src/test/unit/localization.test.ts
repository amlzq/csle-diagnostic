import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as ts from 'typescript';
import { toLocale } from '../../conversion/locale';
import { visit } from 'jsonc-parser';

const root = path.resolve(__dirname, '../../..');
function load(file: string): Record<string, string> {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const seen = new Set<string>();
    visit(source, { onObjectProperty(key) {
        assert.ok(!seen.has(key), file + ': duplicate key ' + key);
        seen.add(key);
    } });
    return JSON.parse(source);
}

function placeholders(value: string) {
    return (value.match(/\{\d+\}/g) ?? []).sort();
}

suite('Localization', () => {
    const manifest = load('package.nls.json');
    const runtime = load('l10n/bundle.l10n.zh-cn.json');
    test('saved region settings work across display languages', () => {
        const regions = { simplified: 'cn', 'traditional.tw': 'twp', 'traditional.hk': 'hk', traditional: 't' };
        for (const locale of ['', '.zh-cn', '.zh-hk', '.zh-mo', '.zh-tw']) {
            const labels = load('package.nls' + locale + '.json');
            for (const [key, value] of Object.entries(regions)) {
                assert.strictEqual(toLocale(labels['cslediagnostic.' + key]), value);
            }
        }
    });
    test('all package contributions have labels', () => {
        const source = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
        for (const [, key] of source.matchAll(/"%(cslediagnostic\.[^%"]+)%"/g)) {
            assert.ok(manifest[key], key);
        }
    });
    test('runtime messages have translations', () => {
        function check(node: ts.Node) {
            if (ts.isCallExpression(node) && node.expression.getText() === 'vscode.l10n.t') {
                const key = node.arguments[0];
                if (ts.isStringLiteralLike(key)) {assert.ok(runtime[key.text], key.text);}
            }
            ts.forEachChild(node, check);
        }
        const files = ts.sys.readDirectory(path.join(root, 'src'), ['.ts'], ['test'], ['**/*.ts']);
        assert.ok(files.length);
        for (const file of files) {
            check(ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true));
        }
    });
    for (const locale of ['zh-cn', 'zh-hk', 'zh-mo', 'zh-tw']) {
        test(locale + ' keys and placeholders', () => {
            const labels = load('package.nls.' + locale + '.json');
            const messages = load('l10n/bundle.l10n.' + locale + '.json');
            assert.deepStrictEqual(Object.keys(labels).sort(), Object.keys(manifest).sort());
            assert.deepStrictEqual(Object.keys(messages).sort(), Object.keys(runtime).sort());
            for (const [key, value] of Object.entries(messages)) {
                assert.ok(value.trim(), key);
                assert.deepStrictEqual(placeholders(value), placeholders(key), key);
            }
        });
    }
});
