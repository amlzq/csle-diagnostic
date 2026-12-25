import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { getExtractor, supportedLanguages } from '../../extractors';
import { createTextDocument } from '../mock/vscode';

suite('Text extractor registry', () => {
    test('registered languages match extension activation events', () => {
        const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../../package.json'), 'utf8'));
        const events: string[] = manifest.activationEvents;
        assert.deepStrictEqual(supportedLanguages.map(id => 'onLanguage:' + id).sort(),
            events.filter(event => event.startsWith('onLanguage:')).sort());
    });

    test('only supported documents use an extractor', () => {
        const doc = createTextDocument('key=网络', 'properties');
        doc.uri = { path: '/.gitconfig' };
        assert.strictEqual(getExtractor(doc), undefined);
        doc.uri.path = '/app.properties';
        assert.ok(getExtractor(doc));
        assert.strictEqual(getExtractor(createTextDocument('网络', 'plaintext')), undefined);
    });

    test('resource extractors return document ranges and respect exclusions', async () => {
        for (const [language, source] of Object.entries({
            json: '{"label":"网络"}', jsonc: '{/*注释*/"label":"网络"}',
            properties: 'label=网络', yaml: 'label: 网络', xml: '<label>网络</label>',
        })) {
            const doc = createTextDocument(source, language);
            doc.isUntitled = true;
            const { extract } = getExtractor(doc)!;
            const values = await extract(doc, {});
            assert.strictEqual(values.length, 1, language);
            assert.strictEqual(values[0].content, '网络');
            assert.strictEqual(doc.getText(values[0].range), '网络');
            assert.deepStrictEqual(await extract(doc, { excludeNames: ['label'] }), []);
            assert.deepStrictEqual(await extract(doc, { includeLiteralExpression: false }), []);
        }
    });
});
