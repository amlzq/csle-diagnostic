import * as assert from 'assert';
import { propertiesValues } from '../../extractors/propertiesExtractor';
import { yamlValues } from '../../extractors/yamlExtractor';
import type { ValueSpan } from '../../extractors/types';

function values(text: string, spans: ValueSpan[]) {
    return spans.map(({ start, end }) => text.slice(start, end));
}

suite('Resource values', () => {
    test('YAML paths, sequences, inline maps and quoted keys', () => {
        const text = 'app:\n  title: 软件\n  labels: [网络, "简体"]\nother: {title: 测试, 键: 词语} # 注释';
        assert.deepStrictEqual(values(text, yamlValues(text, new Set(['app.title', '键']))), ['网络', '简体', '测试']);
        assert.deepStrictEqual(values(text, yamlValues(text, new Set(['title']))), ['网络', '简体', '词语']);
    });
    test('YAML skips malformed documents, aliases and block headers', () => {
        const text = 'bad: ]\n---\na: &a 网络\nb: *a\nc: |- # 注释\n  测试\n';
        assert.deepStrictEqual(values(text, yamlValues(text, new Set())), ['网络', '  测试\n']);
    });
    test('Properties comments, full keys, escaped separators and continued lines', () => {
        const text = ' # 注释\r\n!注释\r\napp.title = 网络\r\nx\\:y: 软件\r\ntitle 简体\\\r\n  测试\r\n键名';
        assert.deepStrictEqual(values(text, propertiesValues(text, new Set(['app.title', 'x:y']))), ['简体', '测试']);
    });
    test('Properties continued keys and inline punctuation', () => {
        const text = '键\\\n 名:值\napp.title=测试#文本';
        assert.deepStrictEqual(values(text, propertiesValues(text, new Set(['键名', 'title']))), ['测试#文本']);
    });
});
