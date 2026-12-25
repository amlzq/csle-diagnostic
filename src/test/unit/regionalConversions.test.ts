import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { createConverter, ensureOpenCC } from '../../conversion/opencc';
import { convertLiteral } from '../../conversion/convertLiteral';

// Snapshot of CsleInspection/src/test/resources/conversions.tsv, in the same column order.
suite('Regional conversion parity', () => {
    const corpus = fs.readFileSync(path.resolve(__dirname, '../../../src/test/resources/conversions.tsv'), 'utf8');
    const [header, ...rows] = corpus.trim().split(/\r?\n/);
    const locales = ['cn', 'twp', 'hk', 't'];
    suiteSetup(async () => {
        await ensureOpenCC();
        assert.strictEqual(header, 'SIMPLIFIED\tTAIWAN\tHONGKONG\tTRADITIONAL');
        assert.ok(rows.length > 0);
    });
    for (const [i, from] of locales.entries()) {
        for (const [j, to] of locales.entries()) {
            if (i === j) {continue;}
            test(from + ' → ' + to, () => {
                const base = createConverter(from, to);
                const custom = createConverter(from, to, [['产品', '短'], ['产品名', '定制软件']]);
                for (const row of rows) {
                    const values = row.split('\t');
                    assert.strictEqual(values.length, 4);
                    assert.strictEqual(convertLiteral(values[i], base), values[j], row);
                    assert.strictEqual(convertLiteral('产品名 ' + values[i], custom), '定制软件 ' + values[j], row);
                }
            });
        }
    }
    test('custom entries cannot rewrite placeholders and escapes', () => {
        const convert = createConverter('cn', 'twp', [['软件', '定制'], ['%s', '错误'], ['\\n', '错误'], ['{0}', '错误']]);
        const tokens = '%s %1$s %(软件)s {0} {软件} {{ 软件 }} ${软件} \\n \\u8f6f';
        assert.strictEqual(convertLiteral('软件' + tokens + '网络', convert), '定制' + tokens + '網路');
    });
});
