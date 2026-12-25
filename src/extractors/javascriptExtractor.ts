import { parse } from '@babel/parser';
import traverse, { NodePath } from '@babel/traverse';
import * as t from '@babel/types';
import * as vscode from 'vscode';
import { normalizeOptions, type ExtractedText, type ExtractOptions, type TextSource } from './types';

export function extractJavaScriptText(
    doc: TextSource,
    options?: ExtractOptions
): ExtractedText[] {
    const text = doc.getText();
    const result: ExtractedText[] = [];
    const seen = new Set<string>();
    const { includeLiteralExpression, includeDocComment } = normalizeOptions(options);

    const push = (content: string, start: number, end: number) => {
        const key = `${start}:${end}`;
        if (seen.has(key)) {return;}
        seen.add(key);
        result.push({
            content,
            range: new vscode.Range(doc.positionAt(start), doc.positionAt(end)),
        });
    };

    let ast: t.File;
    try {
        ast = parse(text, {
            sourceType: 'module',
            plugins: [
                'jsx',
                'typescript', // 支持 tsx
                'classProperties',
                'objectRestSpread',
                'decorators-legacy',
            ],
            ranges: true,
            errorRecovery: true,
        }) as unknown as t.File;
    } catch (e) {
        console.debug('AST parse failed (skipped):', e instanceof Error ? e.message : String(e));
        return result;
    }

    traverse(ast, {
        TemplateLiteral(path: NodePath<t.TemplateLiteral>) {
            path.skip();
            if (!includeLiteralExpression) {return;}
            for (const part of path.node.quasis) {
                const [start, end] = part.range!;
                const raw = text.slice(start, end);
                if (/[一-龥]/.test(raw)) {push(raw, start, end);}
            }
        },
        JSXText(path: NodePath<t.JSXText>) {
            if (!includeLiteralExpression) {return;}
            const value = path.node.value.trim();
            if (value && /[一-龥]/.test(value)) {
                const [start, end] = path.node.range!;
                push(value, start, end);
            }
        },
        JSXAttribute(path: NodePath<t.JSXAttribute>) {
            if (!includeLiteralExpression) {return;}
            const val = path.node.value;
            if (val && val.type === 'StringLiteral' && /[一-龥]/.test(val.value)) {
                const [start, end] = val.range!;
                push(val.value, start, end);
            }
        },
        StringLiteral(path: NodePath<t.StringLiteral>) {
            if (!includeLiteralExpression) {return;}
            // 可选：提取 JSX 外部字符串
            const val = path.node.value;
            if (/[一-龥]/.test(val)) {
                const [start, end] = path.node.range!;
                push(val, start, end);
            }
        },
    });

    if (includeDocComment) {
        for (const c of ast.comments ?? []) {
            if (c.type !== 'CommentBlock') {continue;}
            const start = c.start;
            const end = c.end;
            if (typeof start !== 'number' || typeof end !== 'number') {continue;}
            const raw = doc.getText(new vscode.Range(doc.positionAt(start), doc.positionAt(end)));
            if (raw.startsWith('/**')) {
                push(raw, start, end);
            }
        }
    }

    return result;
}
