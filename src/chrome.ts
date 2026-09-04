import * as vscode from 'vscode';
import {
  BUILT_IN_MARKDOWN_VIEW_TYPES,
  CONTEXT_HAS_CUSTOM_MARKDOWN_PREVIEW,
  SETTING_BREADCRUMBS_EDITOR_TYPE,
  SETTING_HIDDEN_EDITOR_TYPES,
  SETTING_HIDE_BUILT_IN_BUTTONS,
  SETTING_HIDE_BUILT_IN_EDITORS,
  SETTING_HIDE_EDITOR_TYPE_PICKER,
} from './constants';

/**
 * VS Code shows its own Markdown chrome around our editor: an editor-type
 * dropdown in the breadcrumb bar, two built-in Markdown editors in the picker,
 * and its own preview buttons in the title bar. Cursor shows none of that --
 * just two mode buttons -- so each is switched off here.
 *
 * These write to the ACTIVE PROFILE's user settings, which is what makes the
 * behaviour follow the user between profiles. Every write is reversible: turning
 * the corresponding Cursor Style Markdown setting off restores what VS Code had.
 */
export async function applyEditorChrome(): Promise<void> {
  await Promise.all([applyBuiltInButtonVisibility(), applyEditorTypePicker(), applyHiddenEditorTypes()]);
}

export function affectsEditorChrome(event: vscode.ConfigurationChangeEvent): boolean {
  return (
    event.affectsConfiguration(SETTING_HIDE_BUILT_IN_BUTTONS) ||
    event.affectsConfiguration(SETTING_HIDE_EDITOR_TYPE_PICKER) ||
    event.affectsConfiguration(SETTING_HIDE_BUILT_IN_EDITORS)
  );
}

/**
 * The built-in Markdown extension guards its "Open Preview to the Side" and
 * "Open as Preview" buttons with `!hasCustomMarkdownPreview` but never sets that
 * key itself, so setting it leaves only our Preview | Markdown pair.
 */
async function applyBuiltInButtonVisibility(): Promise<void> {
  const hide = readFlag(SETTING_HIDE_BUILT_IN_BUTTONS);
  await vscode.commands.executeCommand('setContext', CONTEXT_HAS_CUSTOM_MARKDOWN_PREVIEW, hide);
}

async function applyEditorTypePicker(): Promise<void> {
  const config = vscode.workspace.getConfiguration();
  const current = config.inspect<boolean>(SETTING_BREADCRUMBS_EDITOR_TYPE)?.globalValue;
  if (readFlag(SETTING_HIDE_EDITOR_TYPE_PICKER)) {
    if (current !== false) {
      await config.update(SETTING_BREADCRUMBS_EDITOR_TYPE, false, vscode.ConfigurationTarget.Global);
    }
    return;
  }
  // Only clear the value we set; never touch an explicit `true` from the user.
  if (current === false) {
    await config.update(SETTING_BREADCRUMBS_EDITOR_TYPE, undefined, vscode.ConfigurationTarget.Global);
  }
}

async function applyHiddenEditorTypes(): Promise<void> {
  const config = vscode.workspace.getConfiguration();
  const current = config.inspect<string[]>(SETTING_HIDDEN_EDITOR_TYPES)?.globalValue ?? [];
  const hide = readFlag(SETTING_HIDE_BUILT_IN_EDITORS);
  const next = hide
    ? [...current, ...BUILT_IN_MARKDOWN_VIEW_TYPES.filter((viewType) => !current.includes(viewType))]
    : current.filter((viewType) => !BUILT_IN_MARKDOWN_VIEW_TYPES.includes(viewType));

  if (next.length === current.length && next.every((viewType, index) => viewType === current[index])) {
    return;
  }
  await config.update(
    SETTING_HIDDEN_EDITOR_TYPES,
    next.length > 0 ? next : undefined,
    vscode.ConfigurationTarget.Global,
  );
}

function readFlag(setting: string): boolean {
  return vscode.workspace.getConfiguration().get<boolean>(setting, true);
}
