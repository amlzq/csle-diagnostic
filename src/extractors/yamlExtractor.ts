import { isMap, isScalar, isSeq, parseAllDocuments, type Node } from 'yaml';
import { resourceExtractor } from './resourceExtractor';
import type { ValueSpan } from './types';

export function yamlValues(text: string, excluded: Set<string>): ValueSpan[] {
    const spans: ValueSpan[] = [];
    function visit(node: Node | null, path: string[]) {
        if (isMap(node)) {
            for (const { key, value } of node.items) {
                if (!isScalar(key)) {continue;}
                const name = String(key.value);
                visit(value as Node | null, [...path, name]);
            }
        } else if (isSeq(node)) {
            for (const item of node.items) {visit(item as Node | null, path);}
        } else if (isScalar(node) && node.range && typeof node.value === 'string') {
            if (excluded.has(path.at(-1) ?? '') || excluded.has(path.join('.'))) {return;}
            let [start, end] = node.range;
            if (node.type === 'BLOCK_LITERAL' || node.type === 'BLOCK_FOLDED') {
                // The header may contain a comment. Keep it outside the edit.
                start = text.indexOf('\n', start) + 1;
                if (!start) {return;}
            } else if (node.type === 'QUOTE_SINGLE' || node.type === 'QUOTE_DOUBLE') {
                start++;
                end--;
            }
            if (start < end) {spans.push({ start, end });}
        }
    }
    for (const doc of parseAllDocuments(text, { prettyErrors: false })) {
        if (!doc.errors.length) {visit(doc.contents, []);}
    }
    return spans;
}

export const extractYamlText = resourceExtractor(yamlValues);
