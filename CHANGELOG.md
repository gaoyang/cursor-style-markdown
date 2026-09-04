# Changelog

## 0.5.1

### Fixed

- Task lists rendered with the checkbox stacked above its label and a stray
  bullet marker. The stylesheet still targeted the old markdown-it DOM rather
  than the rich editor's `<li><label>…</label><div>…</div></li>` structure.
- The formatting toolbar stayed visible at the foot of every document. It was
  correctly marked `hidden`, but an author-level `display: flex` overrides the
  browser's `[hidden] { display: none }` regardless of specificity.

### Added

- Screenshot and changelog for the Marketplace listing.

## 0.5.0

First public release.

- `.md`, `.markdown` and `.mdown` open as a rendered document you edit directly,
  built on TipTap/ProseMirror over a Markdown serializer.
- Edits are ordinary `TextDocument` edits, so undo, dirty state, auto-save,
  split views and Git behave normally.
- **Preview | Markdown** toggle in the editor title bar.
- Formatting shortcuts and a selection toolbar; Markdown input rules.
- GitHub-flavoured Markdown: editable tables with column resizing, task lists,
  strikethrough, autolinks, highlighted code fences, heading anchors, and front
  matter that stays hidden and intact.
- Typography matched to Cursor's Markdown editor, including `#F0F0F0` document
  text on dark themes.
- Hides VS Code's competing Markdown chrome so only the two mode buttons remain.
