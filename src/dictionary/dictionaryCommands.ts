import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';
import { DictValidation, parseDictionary, renderTemplate, removeEntry, upsertEntry, validateSource, validateTarget } from './dictionaryParser';
import { openDictionaryPanel } from '../view/dictionaryPanel';
import { getUserConfig } from '../utils/config';
import { toLabel, toLocale } from '../conversion/locale';

import { dictionaryDirectory, dictionaryFile, readDictionary } from './dictionaryFile';
import { LOCALES, editEntries, initializeDictionary, onDidChangeDictionary } from './dictionaryStore';

let extensionUri: vscode.Uri | undefined;

async function readCurrentText(file: string): Promise<string> {
    return (await readDictionary(file)) ?? '';
}

function currentConvertLocale(): string {
    return toLocale(getUserConfig().convertGlyph);
}

/** 选择词典文件，校验后复制为当前「转换字形」对应的词典。 */
async function importDictionary(locale: string = currentConvertLocale()): Promise<void> {
    const picked = await vscode.window.showOpenDialog({
        canSelectMany: false,
        filters: { [vscode.l10n.t('Dictionary')]: ['txt', 'tsv'] },
    });
    if (!picked || picked.length === 0) {return;}

    let text: string;
    try {
        text = await fs.readFile(picked[0].fsPath, 'utf8');
    } catch {
        void vscode.window.showErrorMessage(vscode.l10n.t('Cannot read custom dictionary: {0}', picked[0].fsPath));
        return;
    }
    const { entries, errors } = parseDictionary(text);
    if (entries.length === 0) {
        void vscode.window.showErrorMessage(vscode.l10n.t('No valid entries found in the selected file.'));
        return;
    }

    const target = dictionaryFile(locale);
    const exists = (await readDictionary(target)) !== undefined;
    if (exists) {
        const overwrite = vscode.l10n.t('Overwrite');
        const answer = await vscode.window.showWarningMessage(
            vscode.l10n.t('Overwrite existing dictionary {0}?', target), { modal: true }, overwrite);
        if (answer !== overwrite) {return;}
    }
    await editEntries(target, () => text);

    void vscode.window.showInformationMessage(errors.length > 0
        ? vscode.l10n.t('Imported {0} entries; {1} invalid lines skipped.', entries.length, errors.length)
        : vscode.l10n.t('Imported {0} entries.', entries.length));
}

/** 随扩展发布的模板（resources/csle-custom-dictionary.txt）；读不到时返回空文本；`{target}`/`{目标}` 按字形替换。 */
async function loadTemplate(locale: string): Promise<string> {
    if (!extensionUri) {return '';}
    const text = await fs.readFile(path.join(extensionUri.fsPath, 'resources', 'csle-custom-dictionary.txt'), 'utf8')
        .catch(() => '');
    return renderTemplate(text, locale);
}

/** 打开当前「转换字形」对应的词典，不存在则用模板创建。 */
async function editDictionary(locale: string = currentConvertLocale()): Promise<void> {
    const file = dictionaryFile(locale);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, await loadTemplate(locale), { encoding: 'utf8', flag: 'wx' }).catch(e => {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') {throw e;}
    });
    await vscode.window.showTextDocument(await vscode.workspace.openTextDocument(vscode.Uri.file(file)));
}

function validationMessage(code: DictValidation | undefined): string | undefined {
    switch (code) {
        case 'empty': return vscode.l10n.t('Must not be empty');
        case 'tab': return vscode.l10n.t('Must not contain tabs');
        case 'whitespace': return vscode.l10n.t('Must not contain whitespace');
        default: return undefined;
    }
}

/** 面板保存词条：校验后写入当前词典；`oldSource` 与 `source` 不同视为改名。 */
async function saveEntry(locale: string, oldSource: string | undefined, source: string, target: string): Promise<string | undefined> {
    const from = source.trim();
    const to = target.trim();
    const error = validationMessage(validateSource(from)) ?? validationMessage(validateTarget(to));
    if (error) {return error;}
    const file = dictionaryFile(locale);
    await editEntries(file, text => {
        if (oldSource !== undefined && oldSource !== from) {text = removeEntry(text, oldSource);}
        return upsertEntry(text, from, to);
    });
    return undefined;
}

async function deleteEntry(locale: string, source: string): Promise<void> {
    const file = dictionaryFile(locale);
    await editEntries(file, text => removeEntry(text, source));
}

/** 去掉字符串字面量两侧的引号与前缀，作为添加词条时 From 的预填值。 */
function stripQuotes(text: string): string {
    return text.replace(/^[rR]?("""|'''|["'`])/, '').replace(/("""|'''|["'`])$/, '');
}

/** 依次输入 From / To，写入当前「转换字形」对应的词典；已有同名源词则替换。 */
async function addEntry(initialSource?: unknown): Promise<boolean> {
    const file = dictionaryFile(currentConvertLocale());
    const glyph = getUserConfig().convertGlyph;

    let prefill = typeof initialSource === 'string' ? stripQuotes(initialSource) : '';
    const editor = vscode.window.activeTextEditor;
    if (prefill === '' && editor && !editor.selection.isEmpty && editor.selection.isSingleLine) {
        prefill = editor.document.getText(editor.selection);
    }

    const source = (await vscode.window.showInputBox({
        title: vscode.l10n.t('Add Custom Dictionary Entry ({0})', glyph),
        prompt: vscode.l10n.t('From: source word (any glyph)'),
        value: prefill.trim(),
        ignoreFocusOut: true,
        validateInput: v => validationMessage(validateSource(v)),
    }))?.trim();
    if (!source) {return false;}

    const text = await readCurrentText(file);
    const existing = parseDictionary(text).entries.find(([s]) => s === source)?.[1];
    const target = (await vscode.window.showInputBox({
        title: vscode.l10n.t('Add Custom Dictionary Entry ({0})', glyph),
        prompt: vscode.l10n.t('To: replacement for "{0}"', source),
        value: existing ?? '',
        ignoreFocusOut: true,
        validateInput: v => validationMessage(validateTarget(v)),
    }))?.trim();
    if (!target) {return false;}

    await editEntries(file, latest => upsertEntry(latest, source, target));
    void vscode.window.showInformationMessage(vscode.l10n.t('Saved: {0} → {1}', source, target));
    return true;
}

/** 导出：把指定字形的词典另存为文件。 */
async function exportDictionary(locale: string): Promise<void> {
    const text = await readCurrentText(dictionaryFile(locale));
    const count = parseDictionary(text).entries.length;
    if (count === 0) {
        void vscode.window.showInformationMessage(vscode.l10n.t('No entries to export.'));
        return;
    }
    const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(path.join(dictionaryDirectory(), `csle-custom-dictionary-${locale}.txt`)),
        filters: { [vscode.l10n.t('Dictionary')]: ['txt'] },
    });
    if (!uri) {return;}
    await fs.writeFile(uri.fsPath, text, 'utf8');
    void vscode.window.showInformationMessage(vscode.l10n.t('Exported {0} entries.', count));
}

/** 下载模板：把随扩展发布的模板文件另存到用户选择的位置。 */
async function downloadTemplate(locale: string): Promise<void> {
    const text = await loadTemplate(locale);
    if (text === '') {
        void vscode.window.showErrorMessage(vscode.l10n.t('Template file not found.'));
        return;
    }
    const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(path.join(
            vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? dictionaryDirectory(), 'csle-custom-dictionary.txt')),
        filters: { [vscode.l10n.t('Dictionary')]: ['txt'] },
    });
    if (!uri) {return;}
    await fs.writeFile(uri.fsPath, text, 'utf8');
    void vscode.window.showInformationMessage(vscode.l10n.t('Template saved to {0}', uri.fsPath));
}

/** 清空：确认后删除指定字形词典中的全部词条（文件保留为空）。 */
async function clearDictionary(locale: string): Promise<void> {
    const file = dictionaryFile(locale);
    const count = parseDictionary(await readCurrentText(file)).entries.length;
    if (count === 0) {return;}
    const clear = vscode.l10n.t('Clear');
    const answer = await vscode.window.showWarningMessage(
        vscode.l10n.t('Clear all {0} entries of {1}? This cannot be undone.', count, toLabel(locale)),
        { modal: true }, clear);
    if (answer !== clear) {return;}
    await editEntries(file, () => '');
}

/** 打开词典管理面板。 */
function manageDictionary(): void {
    openDictionaryPanel({
        locales: LOCALES.map(value => ({ value, label: toLabel(value) })),
        initialLocale: currentConvertLocale(),
        async getState(locale) {
            return { entries: parseDictionary(await readCurrentText(dictionaryFile(locale))).entries };
        },
        save: saveEntry,
        remove: deleteEntry,
        importFile: importDictionary,
        openFile: editDictionary,
        exportFile: exportDictionary,
        downloadTemplate,
        clear: clearDictionary,
        onDidChange: onDidChangeDictionary,
    });
}

export async function registerDictionary(context: vscode.ExtensionContext): Promise<void> {
    extensionUri = context.extensionUri;
    await initializeDictionary(context);
    context.subscriptions.push(
        vscode.commands.registerCommand('cslediagnostic.importDictionary', () => importDictionary()),
        vscode.commands.registerCommand('cslediagnostic.editDictionary', () => editDictionary()),
        vscode.commands.registerCommand('cslediagnostic.addDictionaryEntry', addEntry),
        vscode.commands.registerCommand('cslediagnostic.manageDictionary', manageDictionary),
    );
}
