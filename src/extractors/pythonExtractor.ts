import * as vscode from 'vscode';
import { normalizeOptions, type ExtractedText, type ExtractOptions, type TextSource } from './types';
import type { Node } from 'web-tree-sitter';
import { parseTree } from './treeSitter';

export async function extractPythonText(
    doc: TextSource,
    options?: ExtractOptions
): Promise<ExtractedText[]> {
    const text = doc.getText();
    const result: ExtractedText[] = [];
    const { includeLiteralExpression, includeDocComment } = normalizeOptions(options);

    const tree = await parseTree('python', text);
    if (!tree) {return result;}

    const addRange = (start: number, end: number) => {
        if (start >= end) {return;}
        const range = new vscode.Range(doc.positionAt(start), doc.positionAt(end));
        result.push({ content: doc.getText(range), range });
    };

    const docstringContentRanges = new Set<string>();

    const collectStringContentRanges = (node: Node | null) => {
        if (!node) {return;}
        if (node.type === 'interpolation') {return;}
        if (node.type === 'string_content') {
            docstringContentRanges.add(`${node.startIndex}:${node.endIndex}`);
        }
        for (const child of node.namedChildren) {
            collectStringContentRanges(child);
        }
    };

    const collectDocstrings = (node: Node | null) => {
        if (!node) {return;}

        const maybeAddDocstringFromBody = (bodyNode: Node | null) => {
            if (!bodyNode) {return;}
            const firstStmt = (bodyNode.namedChildren ?? [])[0];
            if (!firstStmt || firstStmt.type !== 'expression_statement') {return;}
            const firstExpr = (firstStmt.namedChildren ?? [])[0];
            if (!firstExpr || firstExpr.type !== 'string') {return;}
            collectStringContentRanges(firstExpr);
        };

        if (node.type === 'module') {
            maybeAddDocstringFromBody(node);
        } else if (node.type === 'function_definition' || node.type === 'class_definition') {
            maybeAddDocstringFromBody(node.childForFieldName('body'));
        }

        for (const child of node.namedChildren) {
            collectDocstrings(child);
        }
    };

    const walk = (node: Node | null) => {
        if (!node) {return;}
        if (node.type === 'interpolation') {return;}
        if (node.type === 'string_content') {
            const key = `${node.startIndex}:${node.endIndex}`;
            const isDocstring = docstringContentRanges.has(key);
            if (isDocstring ? includeDocComment : includeLiteralExpression) {
                addRange(node.startIndex, node.endIndex);
            }
        }
        for (const child of node.namedChildren) {
            walk(child);
        }
    };

    try {
        collectDocstrings(tree.rootNode);
        walk(tree.rootNode);
    } finally {
        tree.delete();
    }
    return result;
}
