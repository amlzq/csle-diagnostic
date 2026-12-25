import * as vscode from 'vscode';
import { Finding } from './scanDocument';
import { FileFindings, ScanSummary } from './scanWorkspace';
import { shiftFinding } from './applyFindings';

/** 保存最近一次扫描结果与范围，供 TreeView 和后续命令使用 */
export class ResultsStore {
    private readonly emitter = new vscode.EventEmitter<void>();
    readonly onDidChange = this.emitter.event;

    files: FileFindings[] = [];
    scope: vscode.Uri[] = [];
    summary: ScanSummary | undefined;

    get total(): number {
        return this.files.reduce((n, f) => n + f.findings.length, 0);
    }

    set(scope: vscode.Uri[], summary: ScanSummary) {
        this.scope = scope;
        this.summary = summary;
        this.files = summary.files;
        this.update();
    }

    clear() {
        this.files = [];
        this.summary = undefined;
        this.update();
    }

    /**
     * 移除已处理的条目；applied 为其中已写入文档的条目，
     * 用于修正同一行内剩余条目的列号。
     */
    resolve(processed: Finding[], applied: Finding[] = []) {
        const done = new Set(processed);
        const edits = new Map<string, Map<number, Finding[]>>();
        for (const finding of applied) {
            const key = finding.uri.toString();
            const line = finding.range.end.line;
            let lines = edits.get(key);
            if (!lines) {lines = new Map(); edits.set(key, lines);}
            const group = lines.get(line);
            if (group) {group.push(finding);}
            else {lines.set(line, [finding]);}
        }
        this.files = this.files
            .map(file => {
                const lines = edits.get(file.uri.toString());
                const findings = file.findings.filter(f => !done.has(f)).map(f => {
                    const group = lines?.get(f.range.start.line);
                    return group ? shiftFinding(f, group) : f;
                });
                return { uri: file.uri, findings };
            })
            .filter(file => file.findings.length > 0);
        this.update();
    }

    /** 重新扫描指定文件并替换其条目（无剩余条目的文件会被移除） */
    async rescanFiles(
        uris: vscode.Uri[],
        scan: (doc: vscode.TextDocument) => Promise<{ findings: Finding[] } | undefined>
    ) {
        const targets = new Map(uris.map(u => [u.toString(), u]));
        const replaced = new Map<string, FileFindings>();
        for (const [key, uri] of targets) {
            const doc = await vscode.workspace.openTextDocument(uri);
            const result = await scan(doc);
            if (result && result.findings.length > 0) {
                replaced.set(key, { uri, findings: result.findings.sort((a, b) => a.range.start.compareTo(b.range.start)) });
            }
        }
        this.files = this.files
            .map(file => replaced.get(file.uri.toString()) ?? (targets.has(file.uri.toString()) ? undefined : file))
            .filter((file): file is FileFindings => file !== undefined);
        this.update();
    }

    private update() {
        this.emitter.fire();
    }

    dispose() {
        this.emitter.dispose();
    }
}
