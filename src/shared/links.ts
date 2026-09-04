/**
 * Pure classification of an `href` found in rendered markdown.
 * No `vscode` dependency so it can be unit tested; the extension host maps
 * the result onto real URIs (see src/linkOpener.ts).
 */

export type LinkTarget =
  | { kind: 'fragment'; id: string }
  | { kind: 'external'; url: string }
  | { kind: 'fileUri'; url: string }
  | { kind: 'absolutePath'; path: string; fragment?: string }
  | { kind: 'workspaceRelative'; path: string; fragment?: string }
  | { kind: 'documentRelative'; path: string; fragment?: string };

/**
 * Schemes we are willing to hand to the OS. Markdown can contain any href and
 * the editor no longer runs HTML through a sanitizer, so anything outside this
 * list (`javascript:`, `data:`, `vscode:`, ...) is refused rather than opened.
 */
const OPENABLE_SCHEMES = new Set(['http', 'https', 'mailto', 'tel', 'sms', 'ftp', 'ftps', 'news', 'irc', 'ssh']);

/** Two or more scheme characters so a Windows drive letter (`C:`) is not mistaken for a scheme. */
const SCHEME_PATTERN = /^([a-z][a-z0-9+.-]+):/i;
/** `C:\...` or `C:/...` — an absolute Windows path, which `Uri.joinPath` would otherwise treat as one segment. */
const WINDOWS_ABSOLUTE_PATTERN = /^[a-z]:[\\/]/i;

export function classifyLink(rawHref: string): LinkTarget | undefined {
  const href = rawHref.trim();
  if (!href) {
    return undefined;
  }
  if (href.startsWith('#')) {
    return { kind: 'fragment', id: safeDecode(href.slice(1)) };
  }
  if (href.startsWith('//')) {
    return { kind: 'external', url: `https:${href}` };
  }
  if (WINDOWS_ABSOLUTE_PATTERN.test(href)) {
    const { path, fragment } = splitPathAndFragment(href);
    return { kind: 'absolutePath', path, fragment };
  }
  const scheme = SCHEME_PATTERN.exec(href)?.[1]?.toLowerCase();
  if (scheme === 'file') {
    return { kind: 'fileUri', url: href };
  }
  if (scheme) {
    return OPENABLE_SCHEMES.has(scheme) ? { kind: 'external', url: href } : undefined;
  }

  const { path, fragment } = splitPathAndFragment(href);
  if (path.startsWith('/')) {
    return { kind: 'workspaceRelative', path: path.replace(/^\/+/, ''), fragment };
  }
  return { kind: 'documentRelative', path, fragment };
}

function splitPathAndFragment(href: string): { path: string; fragment?: string } {
  const hashIndex = href.indexOf('#');
  const beforeHash = hashIndex === -1 ? href : href.slice(0, hashIndex);
  const fragment = hashIndex === -1 ? undefined : safeDecode(href.slice(hashIndex + 1)) || undefined;
  const withoutQuery = beforeHash.replace(/\?.*$/, '');
  // Backslash separators come from Windows-authored documents; Uri.joinPath only splits on "/".
  const path = safeDecode(withoutQuery).replace(/\\/g, '/');
  return { path, fragment };
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
