import * as vscode from 'vscode';
import { normalizeOptions, type ExtractedText, type ExtractOptions, type TextSource } from './types';
import type { Node } from 'web-tree-sitter';
import { parseTree } from './treeSitter';

export async function extractCssText(
    doc: TextSource,
    options?: ExtractOptions
): Promise<ExtractedText[]> {
    const text = doc.getText();
    const result: ExtractedText[] = [];
    const seen = new Set<string>();
    const { includeLiteralExpression, includeDocComment } = normalizeOptions(options);

    if (!includeLiteralExpression && !includeDocComment) {return result;}

    const pushRange = (start: number, end: number) => {
        if (start >= end) {return;}
        const key = `${start}:${end}`;
        if (seen.has(key)) {return;}
        seen.add(key);
        const range = new vscode.Range(doc.positionAt(start), doc.positionAt(end));
        result.push({ content: doc.getText(range), range });
    };

    const tree = await parseTree('css', text);
    if (!tree) {return result;}

    const shouldCaptureTypes = new Set(['string_value']);

    const walk = (node: Node | null) => {
        if (!node) {return;}
        if (options?.skipCssBindings && node.type === 'call_expression' &&
            node.firstNamedChild?.text === 'v-bind') {return;}
        if (includeLiteralExpression && shouldCaptureTypes.has(node.type)) {
            pushRange(node.startIndex, node.endIndex);
        } else if (includeDocComment && node.type === 'comment') {
            const start = node.startIndex;
            const end = node.endIndex;
            const range = new vscode.Range(doc.positionAt(start), doc.positionAt(end));
            const raw = doc.getText(range);
            if (raw.startsWith('/*')) {
                pushRange(start, end);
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
