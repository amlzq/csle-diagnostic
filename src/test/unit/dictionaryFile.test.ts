import * as assert from 'assert';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { readDictionary, updateDictionary } from '../../dictionary/dictionaryFile';
import { upsertEntry } from '../../dictionary/dictionaryParser';

suite('Dictionary files', () => {
    let dir: string;
    setup(async () => {dir = await fs.mkdtemp(path.join(os.tmpdir(), 'csle-dict-'));});
    teardown(async () => {await fs.rm(dir, { recursive: true, force: true });});

    test('merge concurrent edits with the latest file contents', async () => {
        const file = path.join(dir, 'twp.txt');
        assert.strictEqual(await readDictionary(file), undefined);
        await fs.writeFile(file, '# external edit\n');
        await Promise.all(['a', 'b'].map(key => updateDictionary(file, text => upsertEntry(text, key, '值'))));
        assert.strictEqual(await readDictionary(file), '# external edit\na\t值\nb\t值\n');
    });

    test('read failures stop the edit before the transform runs', async () => {
        let ran = false;
        await assert.rejects(updateDictionary(dir, () => {ran = true; return ''; }));
        assert.strictEqual(ran, false);
    });
});
