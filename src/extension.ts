import * as vscode from 'vscode';
import { affectsEditorChrome, applyEditorChrome } from './chrome';
import { COMMAND_SHOW_PREVIEW, COMMAND_SHOW_SOURCE } from './constants';
import { switchActiveEditor, type EditorMode } from './editorSwitcher';
import { MarkdownPreviewProvider } from './previewProvider';

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    MarkdownPreviewProvider.register(context),
    vscode.commands.registerCommand(COMMAND_SHOW_PREVIEW, () => runSwitch('preview')),
    vscode.commands.registerCommand(COMMAND_SHOW_SOURCE, () => runSwitch('source')),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (affectsEditorChrome(event)) {
        void applyEditorChrome();
      }
    }),
  );
  void applyEditorChrome();
}

export function deactivate(): void {
  // Nothing to clean up beyond context.subscriptions.
}

async function runSwitch(target: EditorMode): Promise<void> {
  try {
    await switchActiveEditor(target);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    void vscode.window.showErrorMessage(`Cursor Style Markdown: could not switch editor: ${reason}`);
  }
}
