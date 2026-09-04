/**
 * Webview entry point. Hosts the rich-text Markdown editor, keeps it in sync
 * with the TextDocument on the extension-host side, and routes link clicks.
 */
import './styles.css';
import type { Editor } from '@tiptap/core';
import type {
  ExtensionToWebviewMessage,
  SettingsMessage,
  UpdateMessage,
  WebviewToExtensionMessage,
} from '../shared/messages';
import { joinFrontMatter, splitFrontMatter } from '../shared/frontMatter';
import { createEditor, getMarkdown, setMarkdown } from './editor';
import { setResourceContext } from './resources';
import { createSelectionToolbar } from './toolbar';

interface PersistedState {
  scrollY: number;
}

const SCROLL_PERSIST_DELAY_MS = 150;

const vscode = acquireVsCodeApi<PersistedState>();
const root = document.getElementById('root');
if (!root) {
  throw new Error('Cursor Style Markdown webview: #root container missing');
}

/** Front matter is held here verbatim; the editor never sees it. */
let frontMatter = '';
/** The last body text both sides agree on, used to break update/edit feedback loops. */
let syncedBody: string | undefined;
let scrollPersistTimer: ReturnType<typeof setTimeout> | undefined;

function post(message: WebviewToExtensionMessage): void {
  vscode.postMessage(message);
}

const editor = createEditor(root, {
  onChange: (body) => {
    // Until the host has sent the document, the editor is empty and its own
    // start-up transactions must never be written back -- that would truncate
    // the file just by opening it.
    if (syncedBody === undefined || body === syncedBody) {
      return;
    }
    syncedBody = body;
    post({ type: 'edit', source: joinFrontMatter(frontMatter, body) });
  },
  onSaveRequested: () => post({ type: 'save' }),
});

createSelectionToolbar(editor, root);

function applyUpdate(message: UpdateMessage): void {
  setResourceContext({
    documentBaseUri: message.documentBaseUri,
    workspaceBaseUri: message.workspaceBaseUri,
  });

  const split = splitFrontMatter(message.source);
  frontMatter = split.frontMatter;
  if (split.body === syncedBody) {
    return; // Our own edit came back around; leave the cursor alone.
  }
  syncedBody = split.body;
  setMarkdown(editor, split.body);

  const restored = vscode.getState()?.scrollY;
  if (restored) {
    window.scrollTo(0, restored);
  }
}

function applySettings(message: SettingsMessage, target: Editor): void {
  const style = document.documentElement.style;
  setCssVariable(style, '--md-font-family', message.fontFamily);
  setCssVariable(style, '--md-font-size', message.fontSize ? `${message.fontSize}px` : undefined);
  setCssVariable(style, '--md-line-height', message.lineHeight ? String(message.lineHeight) : undefined);
  setCssVariable(style, '--md-content-max-width', `${message.contentWidth}px`);
  target.setEditable(message.editable);
  document.body.classList.toggle('is-readonly', !message.editable);
  document.body.classList.toggle('md-bright-text', message.brightText);
}

function setCssVariable(style: CSSStyleDeclaration, name: string, value: string | undefined): void {
  if (value && value.trim() !== '') {
    style.setProperty(name, value);
  } else {
    style.removeProperty(name);
  }
}

function scrollToFragment(fragment: string): void {
  const decoded = safeDecode(fragment);
  const slug = decoded.toLowerCase();
  const headings = document.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6');
  for (const heading of headings) {
    if (slugify(heading.textContent ?? '') === slug) {
      heading.scrollIntoView({ block: 'start' });
      return;
    }
  }
}

/** Mirrors GitHub/VS Code heading anchors so in-document links still resolve. */
function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function handleClick(event: MouseEvent): void {
  const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href]');
  if (!anchor) {
    return;
  }
  event.preventDefault();
  const href = anchor.getAttribute('href') ?? '';
  if (href.startsWith('#')) {
    scrollToFragment(href.slice(1));
    return;
  }
  post({ type: 'openLink', href });
}

function persistScrollPosition(): void {
  if (scrollPersistTimer !== undefined) {
    clearTimeout(scrollPersistTimer);
  }
  scrollPersistTimer = setTimeout(() => vscode.setState({ scrollY: window.scrollY }), SCROLL_PERSIST_DELAY_MS);
}

window.addEventListener('message', (event: MessageEvent<ExtensionToWebviewMessage>) => {
  const message = event.data;
  switch (message.type) {
    case 'update':
      applyUpdate(message);
      break;
    case 'settings':
      applySettings(message, editor);
      break;
  }
});
document.addEventListener('click', handleClick);
window.addEventListener('scroll', persistScrollPosition, { passive: true });

post({ type: 'ready' });
