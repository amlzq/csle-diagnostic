import { visit } from 'jsonc-parser';
import { resourceExtractor } from './resourceExtractor';
import type { ValueSpan } from './types';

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

export const extractJsonText = resourceExtractor(jsonValues);
