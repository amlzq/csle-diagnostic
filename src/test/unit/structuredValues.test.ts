import * as assert from 'assert';
import { jsonValues } from '../../extractors/jsonExtractor';
import { xmlValues } from '../../extractors/xmlExtractor';

function extract(parse: typeof jsonValues, source: string, excluded: string[] = []) {
    return parse(source, new Set(excluded)).map(({ start, end }) => source.slice(start, end));
}

suite('JSON and XML values', () => {
    test('JSONC skips comments, keys and excluded paths in arrays', () => {
        const source = '{"中文": [/* 注释 */ {"title":"网络","id":"跳过"}], "title":"简体", "items":["软件"],}';
        assert.deepStrictEqual(extract(jsonValues, source, ['中文.title', 'id', 'items']), ['简体']);
    });
    test('JSON keeps escaped quotes and handles multiline keys', () => {
        const source = '{"app.title":\n"软件","中文":"😀简体\\"测试"}';
        assert.deepStrictEqual(extract(jsonValues, source, ['title']), ['😀简体\\"测试']);
    });
    test('XML uses original offsets for entities, CRLF, CDATA and emoji', () => {
        const source = '<?xml version="1.0"?>\r\n<a x = "😀软件&amp;网络" y=\'网页\'>中文\r\n文字<![CDATA[软件]]><!--注释-->测试<?pi 信息?>网络</a>';
        assert.deepStrictEqual(extract(xmlValues, source), ['😀软件&amp;网络', '网页', '中文\r\n文字', '软件', '测试', '网络']);
    });
    test('XML excludes subtrees, namespace declarations and named attributes', () => {
        const source = '<a xmlns:x="中文"><b title="软件">网络<c/>测试</b><c id="跳过" x:text="软件"/>网络</a>';
        assert.deepStrictEqual(extract(xmlValues, source, ['b', 'id']), ['软件', '网络']);
    });
    test('Malformed documents produce no edits', () => {
        assert.deepStrictEqual(extract(xmlValues, '<a>中文</b>'), []);
        assert.deepStrictEqual(extract(jsonValues, '{"a":"中文"'), []);
    });
});
