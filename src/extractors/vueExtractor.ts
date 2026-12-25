import { NodeTypes, parse, type ElementNode, type SourceLocation } from '@vue/compiler-dom';
import * as vscode from 'vscode';
import { extractCssText } from './cssExtractor';
import { extractJavaScriptText } from './javascriptExtractor';
import type { ExtractedText, ExtractOptions, TextSource } from './types';

function attribute(node: ElementNode, name: string) {
    return node.props.find(prop => prop.type === NodeTypes.ATTRIBUTE && prop.name === name);
}

export async function extractVueText(doc: TextSource, options: ExtractOptions = {}) {
    const text = doc.getText();
    const result: ExtractedText[] = [];
    const excluded = new Set(options.excludeNames);
    let root;
    try {
        root = parse(text, { parseMode: 'sfc' });
    } catch {
        // An incomplete directive or interpolation can change the surrounding text ranges.
        return [];
    }

    function add(loc: SourceLocation) {
        if (!/[一-龥]/.test(loc.source)) {return;}
        const range = new vscode.Range(doc.positionAt(loc.start.offset), doc.positionAt(loc.end.offset));
        result.push({ content: loc.source, range });
    }

    function template(node: ElementNode, rootBlock = false) {
        if (excluded.has(node.tag) || excluded.has(node.tag.toLowerCase())) {return;}
        for (const attr of rootBlock ? [] : node.props) {
            if (attr.type === NodeTypes.ATTRIBUTE && attr.value && !excluded.has(attr.name)) {
                add(attr.value.loc);
            }
        }
        for (const child of node.children) {
            if (child.type === NodeTypes.TEXT) {add(child.loc);}
            if (child.type === NodeTypes.ELEMENT) {template(child);}
        }
    }

    for (const block of root.children) {
        if (block.type !== NodeTypes.ELEMENT || attribute(block, 'src') || excluded.has(block.tag)) {continue;}
        const lang = attribute(block, 'lang');
        const language = lang?.type === NodeTypes.ATTRIBUTE ? lang.value?.content : undefined;
        if (block.tag === 'template' && (!language || language === 'html')) {
            if (options.includeLiteralExpression !== false) {
                template(block, true);
            }
            continue;
        }

        const body = block.children[0]?.loc;
        if (!body) {continue;}
        // Parse only this block, but return ranges in the original document.
        const section = {
            getText: (range?: vscode.Range) => range ? doc.getText(range) : body.source,
            positionAt: (offset: number) => doc.positionAt(body.start.offset + offset),
        };
        if (block.tag === 'script' && (!language || ['js', 'ts', 'jsx', 'tsx'].includes(language))) {
            for (const match of extractJavaScriptText(section, options)) {result.push(match);}
        } else if (block.tag === 'style' && (!language || language === 'css')) {
            const matches = await extractCssText(section, { ...options, includeDocComment: false, skipCssBindings: true });
            for (const match of matches) {result.push(match);}
        }
    }
    return result;
}
