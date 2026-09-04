/**
 * Computes the smallest single-range replacement that turns `oldText` into
 * `newText`. Applying a narrow edit instead of replacing the whole document
 * keeps VS Code's undo stack, cursor positions in other editors and git diffs
 * tight when the WYSIWYG editor serializes the document back to Markdown.
 */
export interface MinimalEdit {
  /** Offset of the first differing character. */
  start: number;
  /** Offset just past the last differing character in `oldText`. */
  end: number;
  /** Replacement text for [start, end). */
  text: string;
}

export function computeMinimalEdit(oldText: string, newText: string): MinimalEdit | undefined {
  if (oldText === newText) {
    return undefined;
  }

  const maxPrefix = Math.min(oldText.length, newText.length);
  let prefix = 0;
  while (prefix < maxPrefix && oldText.charCodeAt(prefix) === newText.charCodeAt(prefix)) {
    prefix += 1;
  }
  // Never split a surrogate pair: back off if we stopped between the halves.
  if (prefix > 0 && isHighSurrogate(oldText.charCodeAt(prefix - 1))) {
    prefix -= 1;
  }

  const maxSuffix = Math.min(oldText.length - prefix, newText.length - prefix);
  let suffix = 0;
  while (
    suffix < maxSuffix &&
    oldText.charCodeAt(oldText.length - 1 - suffix) === newText.charCodeAt(newText.length - 1 - suffix)
  ) {
    suffix += 1;
  }
  if (suffix > 0 && isLowSurrogate(oldText.charCodeAt(oldText.length - suffix))) {
    suffix -= 1;
  }

  return {
    start: prefix,
    end: oldText.length - suffix,
    text: newText.slice(prefix, newText.length - suffix),
  };
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff;
}
