import * as vscode from 'vscode';
import { normalizeOptions, type ExtractedText, type ExtractOptions, type TextSource } from './types';
import type { Node } from 'web-tree-sitter';
import { parseTree } from './treeSitter';

export async function extractDartText(
    doc: TextSource,
    options?: ExtractOptions
): Promise<ExtractedText[]> {
    const text = doc.getText();
    const result: ExtractedText[] = [];
    const { includeLiteralExpression, includeDocComment } = normalizeOptions(options);

    const tree = await parseTree('dart', text);
    if (!tree) {return result;}

    const stripDartString = (raw: string): string => {
        if (!raw) {return raw;}
        const prefixLen = raw[0] === 'r' ? 1 : 0;
        const triple = raw.slice(prefixLen, prefixLen + 3);
        const quoteLen =
            triple === "'''" || triple === '"""'
                ? 3
                : raw[prefixLen] === "'" || raw[prefixLen] === '"'
                    ? 1
                    : 0;
        if (quoteLen === 0) {return raw;}
        if (raw.length < prefixLen + quoteLen * 2) {return raw;}
        return raw.slice(prefixLen + quoteLen, raw.length - quoteLen);
    };

    const walk = (node: Node | null) => {
        if (!node) {return;}

        if (includeLiteralExpression && node.type === 'string_literal') {
            const push = (start: number, end: number) => {
                if (end <= start) {return;}
                const range = new vscode.Range(doc.positionAt(start), doc.positionAt(end));
                result.push({ content: stripDartString(doc.getText(range)), range });
            };
            let cursor = node.startIndex;
            for (const child of node.namedChildren) {
                if (child?.type !== 'template_substitution') {continue;}
                push(cursor, child.startIndex);
                cursor = child.endIndex;
            }
            push(cursor, node.endIndex);
            return; // Nested literals belong to interpolation expressions.
        }

        if (includeDocComment && typeof node.type === 'string' && node.type.includes('comment')) {
            const start = node.startIndex;
            const end = node.endIndex;
            const range = new vscode.Range(doc.positionAt(start), doc.positionAt(end));
            const raw = doc.getText(range);
            if (raw.startsWith('///') || raw.startsWith('/**')) {
                result.push({ content: raw, range });
            }
        }

        for (const child of node.children) {
            walk(child);
        }
    };

    try {
        walk(tree.rootNode);
    } finally {
        tree.delete();
    }
    return result;
}
