import * as vscode from 'vscode';
import { scanDocument } from '../scan/scanDocument';
import { toLabel } from '../conversion/locale';

export async function computeDiagnostics(doc: vscode.TextDocument): Promise<vscode.Diagnostic[]> {
    const result = await scanDocument(doc);
    if (!result) {return [];}

    const message = vscode.l10n.t('Contains {0} (expected {1})', toLabel(result.from), toLabel(result.to));
    return result.findings.map(({ range }) => {
        const diagnostic = new vscode.Diagnostic(range, message, vscode.DiagnosticSeverity.Warning);
        diagnostic.code = 'csle-convert';
        return diagnostic;
    });
}
