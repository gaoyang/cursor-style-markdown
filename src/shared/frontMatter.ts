/**
 * YAML front matter is not representable in the rich-text editor, so it is
 * split off before parsing and restored verbatim on serialization. Without
 * this, opening a file with front matter and typing one character would
 * silently delete the metadata block.
 */
const FRONT_MATTER_PATTERN = /^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/;

export interface SplitDocument {
  /** Front matter including its trailing newline, or '' when absent. */
  frontMatter: string;
  /** Everything after the front matter. */
  body: string;
}

export function splitFrontMatter(source: string): SplitDocument {
  const match = FRONT_MATTER_PATTERN.exec(source);
  if (!match) {
    return { frontMatter: '', body: source };
  }
  return { frontMatter: match[0], body: source.slice(match[0].length) };
}

export function joinFrontMatter(frontMatter: string, body: string): string {
  if (!frontMatter) {
    return body;
  }
  // The captured front matter already ends in a newline unless it ended the file.
  const separator = frontMatter.endsWith('\n') ? '' : '\n';
  return `${frontMatter}${separator}${body}`;
}
