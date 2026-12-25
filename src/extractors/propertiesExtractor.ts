import { resourceExtractor } from './resourceExtractor';
import type { ValueSpan } from './types';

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

export const extractPropertiesText = resourceExtractor(propertiesValues);
