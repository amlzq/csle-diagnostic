import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';

let storageDir = '';
/** 词典目录：设置值（支持 `${workspaceFolder}`，相对路径按首个工作区文件夹解析），留空用扩展存储目录。 */
export function dictionaryDirectory(): string {
    const raw = vscode.workspace.getConfiguration('cslediagnostic')
        .get<string>('customDictionaryDirectory', '').trim();
    if (raw === '') {return storageDir;}
    const folder = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
    const expanded = raw.replace(/\$\{workspaceFolder\}/g, folder);
    return path.isAbsolute(expanded) ? expanded : path.resolve(folder, expanded);
}

export function dictionaryFile(locale: string): string {
    return path.join(dictionaryDirectory(), `${locale}.txt`);
}


export async function readDictionary(file: string): Promise<string | undefined> {
    try {
        return await fs.readFile(file, 'utf8');
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {return undefined;}
        throw error;
    }
}

// Serialize edits to one dictionary. Read inside the queue, after any user prompts.
const pending = new Map<string, Promise<void>>();

export async function updateDictionary(file: string, change: (text: string) => string): Promise<void> {
    const previous = pending.get(file) ?? Promise.resolve();
    const write = previous.catch(() => undefined).then(async () => {
        const current = await readDictionary(file);
        const next = change(current ?? '');
        if (current === next) {return;}
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, next, { encoding: 'utf8', flag: current === undefined ? 'wx' : 'w' });
    });
    pending.set(file, write);
    try {
        await write;
    } finally {
        if (pending.get(file) === write) {pending.delete(file);}
    }
}

export function watchDictionary(context: vscode.ExtensionContext, reloadDictionary: () => Promise<void>) {
    storageDir = path.join(context.globalStorageUri.fsPath, 'dictionaries');
    let watcher: vscode.FileSystemWatcher | undefined;
    const rewatch = () => {
        watcher?.dispose();
        watcher = vscode.workspace.createFileSystemWatcher(
            new vscode.RelativePattern(vscode.Uri.file(dictionaryDirectory()), '*.txt'));
        const reload = () => { void reloadDictionary(); };
        watcher.onDidChange(reload);
        watcher.onDidCreate(reload);
        watcher.onDidDelete(reload);
    };
    rewatch();

    context.subscriptions.push(
        { dispose: () => watcher?.dispose() },
        vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration('cslediagnostic.customDictionaryDirectory')) {
                rewatch();
                void reloadDictionary();
            }
        }),
    );
}
