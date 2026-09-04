import * as vscode from 'vscode';
import { classifyLink } from './shared/links';

/**
 * Opens a link clicked inside the preview. Local files go through the
 * `vscode.open` command so editor associations apply: `.md` targets open in
 * this preview, everything else in whatever editor VS Code would normally use.
 */
export async function openLink(href: string, documentUri: vscode.Uri): Promise<void> {
  const target = classifyLink(href);
  if (!target) {
    return;
  }
  try {
    switch (target.kind) {
      case 'fragment':
        return; // handled inside the webview
      case 'external':
        await vscode.env.openExternal(vscode.Uri.parse(target.url));
        return;
      case 'fileUri':
        await openLocalResource(vscode.Uri.parse(target.url));
        return;
      case 'absolutePath':
        await openLocalResource(vscode.Uri.file(target.path));
        return;
      case 'workspaceRelative': {
        const root = vscode.workspace.getWorkspaceFolder(documentUri)?.uri ?? vscode.Uri.joinPath(documentUri, '..');
        await openLocalResource(vscode.Uri.joinPath(root, target.path));
        return;
      }
      case 'documentRelative':
        await openLocalResource(vscode.Uri.joinPath(documentUri, '..', target.path));
        return;
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    void vscode.window.showErrorMessage(`Cursor Style Markdown: could not open "${href}": ${reason}`);
  }
}

async function openLocalResource(uri: vscode.Uri): Promise<void> {
  let stat: vscode.FileStat;
  try {
    stat = await vscode.workspace.fs.stat(uri);
  } catch {
    void vscode.window.showWarningMessage(`Cursor Style Markdown: file not found: ${uri.fsPath}`);
    return;
  }
  if (stat.type & vscode.FileType.Directory) {
    await vscode.commands.executeCommand('revealInExplorer', uri);
    return;
  }
  await vscode.commands.executeCommand('vscode.open', uri);
}
