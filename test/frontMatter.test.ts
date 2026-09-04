import { describe, expect, test } from 'vitest';
import { joinFrontMatter, splitFrontMatter } from '../src/shared/frontMatter';

describe('splitFrontMatter', () => {
  test('separates a YAML block from the body', () => {
    const { frontMatter, body } = splitFrontMatter('---\ntitle: x\n---\n# Heading\n');
    expect(frontMatter).toBe('---\ntitle: x\n---\n');
    expect(body).toBe('# Heading\n');
  });

  test('leaves a document without front matter untouched', () => {
    const source = '# Heading\n\n---\n\nrule above is not front matter\n';
    expect(splitFrontMatter(source)).toEqual({ frontMatter: '', body: source });
  });

  test('round-trips exactly', () => {
    for (const source of [
      '---\na: 1\n---\nbody\n',
      'no front matter\n',
      '---\na: 1\n---\n',
      '---\r\na: 1\r\n---\r\nbody\r\n',
    ]) {
      const { frontMatter, body } = splitFrontMatter(source);
      expect(joinFrontMatter(frontMatter, body)).toBe(source);
    }
  });

  test('re-adds a separator when front matter ended the file', () => {
    expect(joinFrontMatter('---\na: 1\n---', 'body\n')).toBe('---\na: 1\n---\nbody\n');
  });
});
