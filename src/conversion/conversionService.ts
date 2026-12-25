import type * as vscode from 'vscode';
import { getUserConfig } from '../utils/config';
import { getCustomEntries } from '../dictionary/dictionaryStore';
import { convertLiteral } from './convertLiteral';
import { toLocale } from './locale';
import { createConverter } from './opencc';

export function createDocumentConverter(doc: vscode.TextDocument) {
    const config = getUserConfig(doc);
    const from = toLocale(config.checkGlyph);
    const to = toLocale(config.convertGlyph);
    if (from === to) {return { config, from, to, convert: undefined };}

    const converter = createConverter(from, to, getCustomEntries(to));
    const convert = (original: string) => {
        const fixed = convertLiteral(original, converter);
        return fixed === original ? undefined : fixed;
    };
    return { config, from, to, convert };
}
