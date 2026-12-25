import type { Locale } from '../conversion/opencc';
import { createDocumentConverter } from '../conversion/conversionService';
import * as vscode from 'vscode';
import { getExtractor } from '../extractors';
import { shouldExclude } from '../diagnostics/excludeNames';

export interface Finding {
    uri: vscode.Uri;
    range: vscode.Range;
    /** 文档中该范围的原文 */
    original: string;
    /** 转换后的文本（已含引号等包裹） */
    fixed: string;
}

export interface ScanResult {
    from: Locale;
    to: Locale;
    findings: Finding[];
}

/** 纯扫描：不写入 DiagnosticCollection，返回需要转换的字符串及其转换结果 */
export async function scanDocument(doc: vscode.TextDocument): Promise<ScanResult | undefined> {
    const target = getExtractor(doc);
    if (!target) {return undefined;}

    const { from, to, config, convert } = createDocumentConverter(doc);
    if (!convert) {return { from, to, findings: [] };}
    const { excludeNames, checkLiteralExpression, checkDocComment } = config;

    const matches = await target.extract(doc, {
        excludeNames,
        includeLiteralExpression: checkLiteralExpression,
        includeDocComment: !!target.docComment && checkDocComment,
    });

    const findings: Finding[] = [];
    for (const { content, range } of matches) {
        if (!/[一-龥]/.test(content)) {continue;}
        if (!target.handlesExclusions && shouldExclude(doc, range, excludeNames)) {continue;}
        const original = doc.getText(range);
        const fixed = convert(original);
        if (!fixed) {continue;}
        findings.push({ uri: doc.uri, range, original, fixed });
    }
    return { from, to, findings };
}
