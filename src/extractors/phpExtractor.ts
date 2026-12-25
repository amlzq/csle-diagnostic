import * as vscode from 'vscode';
import { normalizeOptions, type ExtractedText, type ExtractOptions, type TextSource } from './types';
import type { Node } from 'web-tree-sitter';
import { parseTree } from './treeSitter';

export async function extractPhpText(
    doc: TextSource,
    options?: ExtractOptions
): Promise<ExtractedText[]> {
    const text = doc.getText();
    const result: ExtractedText[] = [];
    const { includeLiteralExpression, includeDocComment } = normalizeOptions(options);

    const tree = await parseTree('php', text);
    if (!tree) {return result;}

    const addNodeRange = (node: Node) => {
        const start = node.startIndex;
        const end = node.endIndex;

        const range = new vscode.Range(doc.positionAt(start), doc.positionAt(end));
        result.push({
            content: doc.getText(range),
            range,
        });
    };

    const shouldCaptureTypes = new Set(['string', 'encapsed_string', 'heredoc', 'nowdoc']);

    const walk = (node: Node | null) => {
        if (!node) {return;}

        if (includeLiteralExpression && shouldCaptureTypes.has(node.type)) {
            const body = node.type === 'heredoc' ? node.childForFieldName('value') : node;
            if ((node.type === 'encapsed_string' || node.type === 'heredoc') && body &&
                body.namedChildren.some(child => child && !['string_content', 'escape_sequence'].includes(child.type))) {
                for (const child of body.namedChildren) {
                    if (child?.type === 'string_content') {addNodeRange(child);}
                }
            } else {
                addNodeRange(node);
            }
            return;
        } else if (includeDocComment && node.type === 'comment') {
            const start = node.startIndex;
            const end = node.endIndex;
            const range = new vscode.Range(doc.positionAt(start), doc.positionAt(end));
            const raw = doc.getText(range);
            if (raw.startsWith('/**')) {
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
