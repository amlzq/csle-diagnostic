import * as vscode from 'vscode';
import { getUserConfig } from '../utils/config';
import { extractVueStrings } from '../utils/vueExtractor';
import { jsonValues, xmlValues } from '../utils/structuredValues';
import { propertiesValues, yamlValues } from '../utils/resourceValues';
import { shouldExclude } from '../utils/excludeNames';
import { convertLiteral } from '../utils/convertLiteral';
import { getCustomEntries } from '../utils/dictionaryStore';
import { createConverter, Locale } from '../utils/opencc';
import {
    extractCssStrings,
    extractDartStrings,
    extractHtmlStrings,
    extractPHPStrings,
    extractPythonStrings,
    extractWebStrings,
    ExtractOptions,
} from '../utils/stringExtractor';
import { toLocale } from '../utils/utils';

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

type Extractor = (doc: vscode.TextDocument, options: ExtractOptions) =>
    Promise<{ content: string; range: vscode.Range }[]> | { content: string; range: vscode.Range }[];

/** 返回 undefined 表示该语言不受支持 */
function getExtractor(doc: vscode.TextDocument): { extract: Extractor; docComment: boolean } |
    { resource: typeof yamlValues } | undefined {
    switch (doc.languageId) {
        case 'vue': return { extract: extractVueStrings, docComment: true };
        case 'yaml': return { resource: yamlValues };
        case 'properties':
            // VS Code also uses this language ID for .gitconfig and other configuration files.
            return doc.isUntitled || /\.properties$/i.test(doc.uri.path) ? { resource: propertiesValues } : undefined;
        // HTML/CSS 没有文档注释语法
        case 'css': return { extract: extractCssStrings, docComment: false };
        case 'dart': return { extract: extractDartStrings, docComment: true };
        case 'html': return { extract: extractHtmlStrings, docComment: false };
        case 'javascript':
        case 'javascriptreact': return { extract: extractWebStrings, docComment: true };
        case 'json':
        case 'jsonc': return { resource: jsonValues };
        case 'xml': return { resource: xmlValues };
        case 'php': return { extract: extractPHPStrings, docComment: true };
        case 'python': return { extract: extractPythonStrings, docComment: true };
        case 'typescript':
        case 'typescriptreact': return { extract: extractWebStrings, docComment: true };
        default: return undefined;
    }
}

/** 纯扫描：不写入 DiagnosticCollection，返回需要转换的字符串及其转换结果 */
export async function scanDocument(doc: vscode.TextDocument): Promise<ScanResult | undefined> {
    const target = getExtractor(doc);
    if (!target) {return undefined;}

    const { checkGlyph, convertGlyph, excludeNames, checkLiteralExpression, checkDocComment } = getUserConfig(doc);
    const from = toLocale(checkGlyph);
    const to = toLocale(convertGlyph);
    if (from === to) {return { from, to, findings: [] };}
    const converter = createConverter(from, to, getCustomEntries(to));

    let matches: Awaited<ReturnType<Extractor>>;
    if ('resource' in target) {
        if (!checkLiteralExpression) {return { from, to, findings: [] };}
        const spans = target.resource(doc.getText(), new Set(excludeNames));
        matches = spans.map(({ start, end }) => {
            const range = new vscode.Range(doc.positionAt(start), doc.positionAt(end));
            return { range, content: doc.getText(range) };
        });
    } else {
        matches = await target.extract(doc, {
            excludeNames,
            includeLiteralExpression: checkLiteralExpression,
            includeDocComment: target.docComment && checkDocComment,
        });
    }

    const findings: Finding[] = [];
    for (const { content, range } of matches) {
        if (!/[一-龥]/.test(content)) {continue;}
        if ('extract' in target && shouldExclude(doc, range, excludeNames)) {continue;}
        const original = doc.getText(range);
        const fixed = convertLiteral(original, converter);
        if (!fixed || fixed === original) {continue;}
        findings.push({ uri: doc.uri, range, original, fixed });
    }
    return { from, to, findings };
}
