import { describe, expect, test } from 'vitest';
import { computeMinimalEdit } from '../src/shared/textEdit';

const apply = (oldText: string, edit: { start: number; end: number; text: string }) =>
  oldText.slice(0, edit.start) + edit.text + oldText.slice(edit.end);

describe('computeMinimalEdit', () => {
  test('returns undefined when the texts are identical', () => {
    expect(computeMinimalEdit('# Same', '# Same')).toBeUndefined();
  });

  test('narrows an edit to the changed word only', () => {
    const oldText = '# Title\n\nHello world\n\nTail\n';
    const newText = '# Title\n\nHello brave world\n\nTail\n';
    const edit = computeMinimalEdit(oldText, newText);
    expect(edit).toEqual({ start: 15, end: 15, text: 'brave ' });
    expect(apply(oldText, edit!)).toBe(newText);
  });

  test('handles pure insertion at the end and at the start', () => {
    expect(apply('abc', computeMinimalEdit('abc', 'abcdef')!)).toBe('abcdef');
    expect(apply('abc', computeMinimalEdit('abc', 'xyzabc')!)).toBe('xyzabc');
  });

  test('handles deletion of a whole line', () => {
    const oldText = 'a\nb\nc\n';
    const edit = computeMinimalEdit(oldText, 'a\nc\n')!;
    expect(apply(oldText, edit)).toBe('a\nc\n');
    expect(edit.text).toBe('');
  });

  test('handles a full rewrite', () => {
    const edit = computeMinimalEdit('old', 'new')!;
    expect(edit).toEqual({ start: 0, end: 3, text: 'new' });
  });

  test('handles emptying and filling a document', () => {
    expect(computeMinimalEdit('text', '')).toEqual({ start: 0, end: 4, text: '' });
    expect(computeMinimalEdit('', 'text')).toEqual({ start: 0, end: 0, text: 'text' });
  });

  test('never splits a surrogate pair', () => {
    const oldText = 'a👍b';
    const newText = 'a👍c';
    const edit = computeMinimalEdit(oldText, newText)!;
    expect(apply(oldText, edit)).toBe(newText);
    expect(oldText.slice(0, edit.start)).not.toMatch(/[\uD800-\uDBFF]$/);

    const dropped = computeMinimalEdit('a👍b', 'ab')!;
    expect(apply('a👍b', dropped)).toBe('ab');
  });

  test('produces an applicable edit for repeated content', () => {
    const oldText = 'aaa';
    const newText = 'aaaa';
    expect(apply(oldText, computeMinimalEdit(oldText, newText)!)).toBe(newText);
  });
});
