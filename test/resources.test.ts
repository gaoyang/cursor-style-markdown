import { describe, expect, test } from 'vitest';
import { resolveResourceUrl } from '../src/webview/resources';

const context = {
  documentBaseUri: 'https://file+.vscode-resource.vscode-cdn.net/Users/me/repo/docs',
  workspaceBaseUri: 'https://file+.vscode-resource.vscode-cdn.net/Users/me/repo',
};

describe('resolveResourceUrl', () => {
  test('leaves absolute and data URLs untouched', () => {
    expect(resolveResourceUrl('https://img.example.com/a.png', context)).toBe('https://img.example.com/a.png');
    expect(resolveResourceUrl('data:image/png;base64,AAAA', context)).toBe('data:image/png;base64,AAAA');
    expect(resolveResourceUrl('//cdn.example.com/a.png', context)).toBe('//cdn.example.com/a.png');
  });

  test('resolves document-relative paths, including parent traversal', () => {
    expect(resolveResourceUrl('img/diagram.png', context)).toBe(`${context.documentBaseUri}/img/diagram.png`);
    expect(resolveResourceUrl('./img/diagram.png', context)).toBe(`${context.documentBaseUri}/img/diagram.png`);
    expect(resolveResourceUrl('../assets/logo.svg', context)).toBe(`${context.workspaceBaseUri}/assets/logo.svg`);
  });

  test('resolves leading-slash paths against the workspace root', () => {
    expect(resolveResourceUrl('/assets/logo.svg', context)).toBe(`${context.workspaceBaseUri}/assets/logo.svg`);
  });

  test('falls back to the document directory when there is no workspace', () => {
    expect(resolveResourceUrl('/assets/logo.svg', { documentBaseUri: context.documentBaseUri })).toBe(
      `${context.documentBaseUri}/assets/logo.svg`,
    );
  });

  test('percent-encodes spaces so the webview can fetch the file', () => {
    expect(resolveResourceUrl('my image.png', context)).toBe(`${context.documentBaseUri}/my%20image.png`);
  });

  test('returns the input unchanged when empty', () => {
    expect(resolveResourceUrl('', context)).toBe('');
  });
});
