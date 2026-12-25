import { visit } from 'jsonc-parser';
import { SaxesParser } from 'saxes';
import type { ValueSpan } from './resourceValues';

export function jsonValues(text: string, excluded: Set<string>): ValueSpan[] {
    const spans: ValueSpan[] = [];
    let invalid = false;
    visit(text, {
        onError: () => { invalid = true; },
        onLiteralValue(value, offset, length, _line, _column, path) {
            if (typeof value !== 'string') {return;}
            const keys = path().filter((key): key is string => typeof key === 'string');
            const name = keys.at(-1);
            if (name !== undefined && (excluded.has(name) || excluded.has(keys.join('.')) ||
                excluded.has(name.slice(name.lastIndexOf('.') + 1)))) {return;}
            spans.push({ start: offset + 1, end: offset + length - 1 });
        },
    }, { allowTrailingComma: true });
    return invalid ? [] : spans;
}

export function xmlValues(text: string, excluded: Set<string>): ValueSpan[] {
    const parser = new SaxesParser();
    const spans: ValueSpan[] = [];
    let cursor = 0;
    let depth = 0;
    let skippedDepth = 0;
    let skipAttributes = false;
    let invalid = false;
    function add(start: number, end: number) {
        if (start < end && /[一-龥]/.test(text.slice(start, end))) {
            spans.push({ start, end });
        }
    }

    // Saxes reports UTF-16 positions in the original source. Decoded event
    // values cannot be used as offsets because entities and CRLF change length.
    parser.on('error', () => { invalid = true; });
    parser.on('opentagstart', tag => {
        skipAttributes = skippedDepth > 0 || excluded.has(tag.name);
    });
    parser.on('attribute', attr => {
        if (skipAttributes || excluded.has(attr.name) || attr.name === 'xmlns' ||
            attr.name.startsWith('xmlns:')) {return;}
        const end = parser.position - 1;
        add(text.lastIndexOf(text[end], end - 1) + 1, end);
    });
    parser.on('opentag', () => {
        depth++;
        if (skipAttributes) {skippedDepth++;}
        cursor = parser.position;
    });
    parser.on('closetag', () => {
        depth--;
        if (skippedDepth) {skippedDepth--;}
        cursor = parser.position;
    });
    // Text fires after '<', comment after '--' but before the closing '>'.
    parser.on('text', () => {
        const end = parser.position - 1;
        if (depth && !skippedDepth) {add(cursor, end);}
        cursor = end;
    });
    parser.on('comment', () => { cursor = parser.position + 1; });
    parser.on('processinginstruction', () => { cursor = parser.position; });
    parser.on('cdata', () => {
        if (!skippedDepth) {add(cursor + '<![CDATA['.length, parser.position - 3);}
        cursor = parser.position;
    });
    parser.write(text).close();
    return invalid ? [] : spans;
}
