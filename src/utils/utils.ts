import { Locale } from './opencc';
import * as vscode from 'vscode';

// Settings store the localized enum label. A workspace may have been saved
// under a different display language than the current VS Code window.
export function toLocale(glyph: string): Locale {
    switch (glyph) {
        case 'Chinese (Taiwan)':
        case '中文（台湾）':
        case '中文（台灣）':
            return 'twp';
        case 'Chinese (Hong Kong)':
        case '中文（香港）':
            return 'hk';
        case 'Traditional Chinese':
        case '繁体中文':
        case '繁體中文':
            return 't';
        default:
            return 'cn';
    }
}

export function toLabel(locale: Locale): string {
    let label: string;
    switch (locale) {
        case 'cn':
            label = vscode.l10n.t('Simplified Chinese');
            break;
        case 'twp':
            label = vscode.l10n.t('Chinese (Taiwan)');
            break;
        case 'hk':
            label = vscode.l10n.t('Chinese (Hong Kong)');
            break;
        case 't':
            label = vscode.l10n.t('Traditional Chinese');
            break;
        default:
            label = vscode.l10n.t('Simplified Chinese');
            break;
    }
    return label;
}