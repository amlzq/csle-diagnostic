import { toLabel } from '../conversion/locale';
import { createDocumentConverter } from '../conversion/conversionService';
import * as vscode from 'vscode';

export class CsleCodeActionProvider implements vscode.CodeActionProvider {
    provideCodeActions(
        document: vscode.TextDocument,
        range: vscode.Range,
        context: vscode.CodeActionContext
    ): vscode.CodeAction[] {

        const actions: vscode.CodeAction[] = [];

        const { to, convert } = createDocumentConverter(document);
        if (!convert) {return actions;}

        for (const diagnostic of context.diagnostics) {
            if (diagnostic.code !== 'csle-convert') {continue;}

            const original = document.getText(diagnostic.range);
            const fixed = convert(original);
            if (!fixed) {continue;}

            const action = new vscode.CodeAction(
                vscode.l10n.t('Convert to {0}', toLabel(to)),
                vscode.CodeActionKind.QuickFix
            );
            action.edit = new vscode.WorkspaceEdit();
            action.edit.replace(document.uri, diagnostic.range, fixed);
            action.diagnostics = [diagnostic];
            action.isPreferred = true;
            actions.push(action);

            const addAction = new vscode.CodeAction(
                vscode.l10n.t('Add to custom dictionary…'),
                vscode.CodeActionKind.QuickFix
            );
            addAction.command = {
                command: 'cslediagnostic.addDictionaryEntry',
                title: addAction.title,
                arguments: [original],
            };
            addAction.diagnostics = [diagnostic];
            actions.push(addAction);
        }
        return actions;
    }
}
