import * as assert from 'assert';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { getCustomEntries, reloadDictionary } from '../dictionary/dictionaryStore';
import { withConfig } from './utils';

suite('Dictionary cache', function () {
    this.timeout(30000);
    test('switching to an empty folder clears old entries', async () => {
        const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'csle-dictionary-'));
        try {
            const empty = path.join(dir, 'empty');
            await fs.mkdir(empty);
            await fs.writeFile(path.join(dir, 'twp.txt'), '软件\t自定义\n');
            await withConfig({ customDictionaryDirectory: dir }, async () => {
                await reloadDictionary();
                assert.deepStrictEqual(getCustomEntries('twp'), [['软件', '自定义']]);
                await withConfig({ customDictionaryDirectory: empty }, async () => {
                    await reloadDictionary();
                    assert.deepStrictEqual(getCustomEntries('twp'), []);
                });
            });
        } finally {
            await fs.rm(dir, { recursive: true, force: true });
        }
    });
});
