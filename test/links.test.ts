import { describe, expect, test } from 'vitest';
import { classifyLink } from '../src/shared/links';

describe('classifyLink', () => {
  test('returns undefined for an empty href', () => {
    expect(classifyLink('   ')).toBeUndefined();
  });

  test('treats hash-only links as in-document fragments and decodes them', () => {
    expect(classifyLink('#single-switch%20operation')).toEqual({ kind: 'fragment', id: 'single-switch operation' });
  });

  test('treats http, https and mailto as external', () => {
    expect(classifyLink('https://example.com/a?b=1#c')).toEqual({ kind: 'external', url: 'https://example.com/a?b=1#c' });
    expect(classifyLink('mailto:ops@example.com')).toEqual({ kind: 'external', url: 'mailto:ops@example.com' });
  });

  test('refuses schemes that must never reach the OS', () => {
    for (const href of ['javascript:alert(1)', 'data:text/html,<script>', 'vscode:extension/x', 'command:foo']) {
      expect(classifyLink(href)).toBeUndefined();
    }
  });

  test('upgrades protocol-relative links to https', () => {
    expect(classifyLink('//cdn.example.com/x.png')).toEqual({ kind: 'external', url: 'https://cdn.example.com/x.png' });
  });

  test('keeps file: URIs distinct so they open in the editor', () => {
    expect(classifyLink('file:///Users/me/docs/a.md')).toEqual({ kind: 'fileUri', url: 'file:///Users/me/docs/a.md' });
  });

  test('resolves leading-slash paths against the workspace root', () => {
    expect(classifyLink('/docs/concepts.md#layer-3')).toEqual({
      kind: 'workspaceRelative',
      path: 'docs/concepts.md',
      fragment: 'layer-3',
    });
  });

  test('resolves other paths against the document, stripping query and decoding', () => {
    expect(classifyLink('./my%20file.md?raw=1')).toEqual({ kind: 'documentRelative', path: './my file.md', fragment: undefined });
    expect(classifyLink('../concepts.md')).toEqual({ kind: 'documentRelative', path: '../concepts.md', fragment: undefined });
  });

  test('treats Windows drive paths as absolute local paths with forward slashes', () => {
    expect(classifyLink('C:\\notes\\a.md#top')).toEqual({ kind: 'absolutePath', path: 'C:/notes/a.md', fragment: 'top' });
    expect(classifyLink('d:/notes/a.md')).toEqual({ kind: 'absolutePath', path: 'd:/notes/a.md', fragment: undefined });
  });

  test('normalizes backslash separators in relative links', () => {
    expect(classifyLink('sub\\file.md')).toEqual({ kind: 'documentRelative', path: 'sub/file.md', fragment: undefined });
  });
});
