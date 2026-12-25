import type * as vscode from 'vscode';
import { extractCssText } from './cssExtractor';
import { extractDartText } from './dartExtractor';
import { extractHtmlText } from './htmlExtractor';
import { extractJavaScriptText } from './javascriptExtractor';
import { extractJsonText } from './jsonExtractor';
import { extractPhpText } from './phpExtractor';
import { extractPropertiesText } from './propertiesExtractor';
import { extractPythonText } from './pythonExtractor';
import { extractVueText } from './vueExtractor';
import { extractXmlText } from './xmlExtractor';
import { extractYamlText } from './yamlExtractor';
import type { TextExtractor } from './types';

export { prewarmTreeSitterRuntime } from './treeSitter';
export type { ExtractedText, ExtractOptions, TextExtractor } from './types';

interface LanguageSupport {
    extract: TextExtractor;
    docComment?: boolean;
    handlesExclusions?: boolean;
}

const script = { extract: extractJavaScriptText, docComment: true };
const json = { extract: extractJsonText, handlesExclusions: true };
const languages = new Map<string, LanguageSupport>([
    ['css', { extract: extractCssText }],
    ['dart', { extract: extractDartText, docComment: true }],
    ['html', { extract: extractHtmlText }],
    ['javascript', script],
    ['javascriptreact', script],
    ['json', json],
    ['jsonc', json],
    ['php', { extract: extractPhpText, docComment: true }],
    ['properties', { extract: extractPropertiesText, handlesExclusions: true }],
    ['python', { extract: extractPythonText, docComment: true }],
    ['typescript', script],
    ['typescriptreact', script],
    ['vue', { extract: extractVueText, docComment: true }],
    ['xml', { extract: extractXmlText, handlesExclusions: true }],
    ['yaml', { extract: extractYamlText, handlesExclusions: true }],
]);

export const supportedLanguages = [...languages.keys()];

export function getExtractor(doc: vscode.TextDocument): LanguageSupport | undefined {
    // VS Code also assigns 'properties' to .gitconfig and other configuration files.
    if (doc.languageId === 'properties' && !doc.isUntitled && !/\.properties$/i.test(doc.uri.path)) {
        return undefined;
    }
    return languages.get(doc.languageId);
}
