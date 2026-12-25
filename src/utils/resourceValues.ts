import { isMap, isScalar, isSeq, parseAllDocuments, type Node } from 'yaml';

export interface ValueSpan {
    start: number;
    end: number;
}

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

export function propertiesValues(text: string, excluded: Set<string>): ValueSpan[] {
    const spans: ValueSpan[] = [];
    // Join continued lines for key parsing, retaining physical offsets for edits.
    let logical = '';
    let parts: { offset: number; start: number; end: number }[] = [];
    for (const line of text.matchAll(/[^\r\n]*(?:\r\n?|\n|$)/g)) {
        const body = line[0].replace(/[\r\n]+$/, '').replace(/^[ \t\f]+/, '');
        if (!parts.length && (!body || /^[#!]/.test(body))) {continue;}
        const continued = (body.match(/\\+$/)?.[0].length ?? 0) % 2 === 1;
        const start = line.index! + line[0].indexOf(body);
        const fragment = continued ? body.slice(0, -1) : body;
        parts.push({ offset: logical.length, start, end: start + fragment.length });
        logical += fragment;
        if (continued) {continue;}

        const key = /^(?:\\.|[^\\:= \t\f])*/.exec(logical)![0];
        const name = key.replace(/\\(?:u([\da-fA-F]{4})|(.))/g, (_, hex, char) =>
            hex ? String.fromCharCode(parseInt(hex, 16)) : char);
        if (!excluded.has(name)) {
            const separator = /^[ \t\f]*[:=]?[ \t\f]*/.exec(logical.slice(key.length))![0];
            const valueOffset = key.length + separator.length;
            for (const part of parts) {
                const from = part.start + Math.max(0, valueOffset - part.offset);
                if (from < part.end) {spans.push({ start: from, end: part.end });}
            }
        }
        parts = [];
        logical = '';
    }
    return spans;
}
