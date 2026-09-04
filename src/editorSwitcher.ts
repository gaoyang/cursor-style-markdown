import * as path from 'node:path';
import * as vscode from 'vscode';
import { PREVIEW_VIEW_TYPE, TEXT_EDITOR_VIEW_TYPE } from './constants';

export type EditorMode = 'preview' | 'source';

interface ActiveMarkdownTab {
  tab: vscode.Tab;
  uri: vscode.Uri;
  mode: EditorMode;
}

const SAVE_AND_SWITCH = 'Save and Switch';

/**
 * Swap the active tab between the rendered preview and the raw text editor,
 * in place, the way Cursor's Preview / Markdown toggle behaves.
 *
 * VS Code keeps custom-editor tabs and text-editor tabs for the same file as
 * separate editors, so `vscode.openWith` alone would leave the old tab open.
 * We open the replacement in the same group and then close the original tab.
 */
export async function switchActiveEditor(target: EditorMode): Promise<void> {
  const active = describeActiveTab();
  if (!active) {
    void vscode.window.showInformationMessage('Cursor Style Markdown: open a Markdown file first.');
    return;
  }
  if (active.mode === target) {
    return;
  }
  if (active.uri.scheme === 'untitled') {
    void vscode.window.showInformationMessage('Cursor Style Markdown: save the file before opening the preview.');
    return;
  }

  // Closing a dirty tab would trigger VS Code's own "Save?" dialog, because the
  // preview tab does not count as another view of the same editor. Save first.
  if (!(await ensureSaved(active.uri))) {
    return;
  }

  const viewType = target === 'preview' ? PREVIEW_VIEW_TYPE : TEXT_EDITOR_VIEW_TYPE;
  await vscode.commands.executeCommand('vscode.openWith', active.uri, viewType, {
    viewColumn: active.tab.group.viewColumn,
    preview: false,
  } satisfies vscode.TextDocumentShowOptions);
  await vscode.window.tabGroups.close(active.tab, true);
}

export function describeActiveTab(): ActiveMarkdownTab | undefined {
  const tab = vscode.window.tabGroups.activeTabGroup.activeTab;
  if (!tab) {
    return undefined;
  }
  const { input } = tab;
  if (input instanceof vscode.TabInputText) {
    return { tab, uri: input.uri, mode: 'source' };
  }
  if (input instanceof vscode.TabInputCustom && input.viewType === PREVIEW_VIEW_TYPE) {
    return { tab, uri: input.uri, mode: 'preview' };
  }
  return undefined;
}

/**
 * Returns true when the document is clean (or was just saved). With auto-save
 * enabled the file would be written within moments anyway, so save silently;
 * with auto-save off, ask, because switching views should not silently commit
 * in-progress edits to disk.
 */
async function ensureSaved(uri: vscode.Uri): Promise<boolean> {
  const document = vscode.workspace.textDocuments.find((candidate) => candidate.uri.toString() === uri.toString());
  if (!document?.isDirty) {
    return true;
  }
  const autoSave = vscode.workspace.getConfiguration('files', uri).get<string>('autoSave', 'off');
  if (autoSave === 'off') {
    const choice = await vscode.window.showWarningMessage(
      `Cursor Style Markdown needs to save "${path.basename(uri.path)}" before switching views.`,
      { modal: true },
      SAVE_AND_SWITCH,
    );
    if (choice !== SAVE_AND_SWITCH) {
      return false;
    }
  }
  return document.save();
}
