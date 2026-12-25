import type * as vscode from 'vscode';

export interface ExtractedText {
    content: string;
    range: vscode.Range;
}

export interface ValueSpan {
    start: number;
    end: number;
}

export type TextSource = Pick<vscode.TextDocument, 'getText' | 'positionAt'>;
export type TextExtractor = (doc: TextSource, options: ExtractOptions) => ExtractedText[] | Promise<ExtractedText[]>;

export type ExtractOptions = {
    excludeNames?: string[];
    skipCssBindings?: boolean;
    includeLiteralExpression?: boolean;
    includeDocComment?: boolean;
};

export const normalizeOptions = (options?: ExtractOptions) => {
    return {
        includeLiteralExpression: options?.includeLiteralExpression ?? true,
        includeDocComment: options?.includeDocComment ?? false,
    };
};
