import * as vscode from 'vscode';
import { type DictEntry, parseDictionary } from './dictionaryParser';
import { dictionaryDirectory, dictionaryFile, readDictionary, watchDictionary, updateDictionary } from './dictionaryFile';

export const LOCALES = ['cn', 'twp', 'hk', 't'] as const;

const entriesByLocale = new Map<string, ReadonlyArray<DictEntry>>();
/** 各字形词典文件上次读到的原文，用于跳过内容未变的重复重载（避免重复警告与重复诊断）。 */
const textByLocale = new Map<string, string>();
const NO_ENTRIES: ReadonlyArray<DictEntry> = [];
const changeEmitter = new vscode.EventEmitter<void>();

export const onDidChangeDictionary = changeEmitter.event;

/**
 * 返回转换到字形 `to`（cn / twp / hk / t）时生效的词条。词典未变化时返回同一个数组，
 * 供 createConverter 以数组引用缓存匹配树。
 */
export function getCustomEntries(to: string): ReadonlyArray<DictEntry> {
    return entriesByLocale.get(to) ?? NO_ENTRIES;
}

let generation = 0;
let activeDirectory: string | undefined;

export async function reloadDictionary(): Promise<void> {
    const request = ++generation;
    const directory = dictionaryDirectory();
    const files = await Promise.all(LOCALES.map(async locale => {
        const file = dictionaryFile(locale);
        try {
            return { locale, file, text: await readDictionary(file) };
        } catch {
            void vscode.window.showWarningMessage(vscode.l10n.t('Cannot read custom dictionary: {0}', file));
            return undefined;
        }
    }));
    if (request !== generation) {return;}
    let changed = false;
    if (directory !== activeDirectory) {
        changed = entriesByLocale.size > 0;
        entriesByLocale.clear();
        textByLocale.clear();
        activeDirectory = directory;
    }
    for (const item of files) {
        if (!item) {continue;}
        const { locale, file, text } = item;
        if (textByLocale.get(locale) === text) {continue;}
        changed = true;
        if (text === undefined) {
            textByLocale.delete(locale);
            entriesByLocale.delete(locale);
            continue;
        }
        textByLocale.set(locale, text);
        const { entries, errors } = parseDictionary(text);
        entriesByLocale.set(locale, entries);
        if (errors.length > 0) {
            void vscode.window.showWarningMessage(vscode.l10n.t(
                'Custom dictionary {0}: {1} invalid lines skipped (first: line {2}).',
                file, errors.length, errors[0].line));
        }
    }
    if (changed) {changeEmitter.fire();}
}

export async function editEntries(file: string, change: (text: string) => string) {
    await updateDictionary(file, change);
    await reloadDictionary();
}

export async function initializeDictionary(context: vscode.ExtensionContext) {
    context.subscriptions.push(changeEmitter);
    watchDictionary(context, reloadDictionary);
    await reloadDictionary();
}
