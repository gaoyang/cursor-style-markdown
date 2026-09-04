/**
 * Selection toolbar: the discoverable half of "bold like Cursor". The keyboard
 * shortcuts come from TipTap; this surfaces them when text is selected.
 */
import type { Editor } from '@tiptap/core';

interface ToolbarAction {
  label: string;
  title: string;
  markName: string;
  run: (editor: Editor) => void;
  className?: string;
}

const ACTIONS: ToolbarAction[] = [
  { label: 'B', title: 'Bold (⌘B)', markName: 'bold', run: (e) => e.chain().focus().toggleBold().run(), className: 'md-toolbar-bold' },
  { label: 'I', title: 'Italic (⌘I)', markName: 'italic', run: (e) => e.chain().focus().toggleItalic().run(), className: 'md-toolbar-italic' },
  { label: 'S', title: 'Strikethrough (⌘⇧S)', markName: 'strike', run: (e) => e.chain().focus().toggleStrike().run(), className: 'md-toolbar-strike' },
  { label: '<>', title: 'Inline code (⌘E)', markName: 'code', run: (e) => e.chain().focus().toggleCode().run() },
];

const TOOLBAR_OFFSET_PX = 8;

export function createSelectionToolbar(editor: Editor, root: HTMLElement): () => void {
  const toolbar = document.createElement('div');
  toolbar.className = 'md-toolbar';
  toolbar.setAttribute('role', 'toolbar');
  toolbar.setAttribute('aria-label', 'Text formatting');
  toolbar.hidden = true;

  const buttons = ACTIONS.map((action) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;
    button.title = action.title;
    button.className = ['md-toolbar-button', action.className].filter(Boolean).join(' ');
    // mousedown would move focus out of the editor and collapse the selection.
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => action.run(editor));
    toolbar.append(button);
    return { action, button };
  });

  root.append(toolbar);

  const update = (): void => {
    const { state, view } = editor;
    const { empty, from, to } = state.selection;
    if (empty || !editor.isEditable || !view.hasFocus()) {
      toolbar.hidden = true;
      return;
    }
    for (const { action, button } of buttons) {
      button.classList.toggle('is-active', editor.isActive(action.markName));
    }
    toolbar.hidden = false;

    const start = view.coordsAtPos(from);
    const end = view.coordsAtPos(to);
    const bounds = root.getBoundingClientRect();
    const centre = (Math.min(start.left, end.left) + Math.max(start.right, end.right)) / 2;
    const left = centre - bounds.left - toolbar.offsetWidth / 2;
    const top = Math.min(start.top, end.top) - bounds.top - toolbar.offsetHeight - TOOLBAR_OFFSET_PX;
    toolbar.style.left = `${Math.max(TOOLBAR_OFFSET_PX, left)}px`;
    toolbar.style.top = `${Math.max(TOOLBAR_OFFSET_PX, top)}px`;
  };

  const hide = (): void => {
    toolbar.hidden = true;
  };

  editor.on('selectionUpdate', update);
  editor.on('transaction', update);
  editor.on('blur', hide);
  window.addEventListener('scroll', update, { passive: true });

  return () => {
    editor.off('selectionUpdate', update);
    editor.off('transaction', update);
    editor.off('blur', hide);
    window.removeEventListener('scroll', update);
    toolbar.remove();
  };
}
