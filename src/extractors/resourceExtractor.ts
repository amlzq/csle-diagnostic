import * as vscode from 'vscode';
import type { TextExtractor, ValueSpan } from './types';

// Structured formats resolve key and path exclusions while walking the source.
export function resourceExtractor(values: (text: string, excluded: Set<string>) => ValueSpan[]): TextExtractor {
    return (doc, options) => {
        if (options.includeLiteralExpression === false) {return [];}
        return values(doc.getText(), new Set(options.excludeNames)).map(({ start, end }) => {
            const range = new vscode.Range(doc.positionAt(start), doc.positionAt(end));
            return { range, content: doc.getText(range) };
        });
    };
}
