# MD Reader

Cursor-style Markdown for VS Code. Every `.md` file opens as a rendered document
that you **edit directly** — the preview is the editor. The editor title bar shows
two buttons, **Preview** and **Markdown**, that swap the tab in place between the
rendered view and the raw text.

## Why

Cursor renders Markdown in a native rich-text editor: a centred 800px column,
borderless headings, soft code surfaces, and you type straight into the rendered
page. VS Code's built-in preview is full-width, read-only, with underlined
headings and boxed code blocks. MD Reader gives VS Code the Cursor experience,
typography values included, while staying an ordinary extension.

## Features

- `.md`, `.markdown` and `.mdown` files open rendered by default, and are editable in place
- Formatting while you type: `⌘B` bold, `⌘I` italic, `⌘⇧S` strikethrough, `⌘E` code, Markdown input rules (`# `, `- `, `> `, ``` ``` ```), and a formatting toolbar on selection
- Live tables, task lists you can tick, and drag-to-resize table columns
- Edits are ordinary document edits, so undo, dirty state, auto-save, split views and Git all behave normally
- **Preview / Markdown** toggle in the editor title bar (also in the Command Palette as `MD Reader: Preview` / `MD Reader: Markdown`)
- Typography, spacing and surfaces match Cursor's Markdown editor; colours follow the active theme (light, dark, high contrast) and the preview updates live while the file is edited elsewhere
- Hides VS Code's own "Open Preview" title-bar buttons on Markdown files so only the Preview / Markdown toggle remains (`mdReader.hideBuiltInPreviewButtons`, default on)
- GitHub-flavoured rendering: tables, task lists, strikethrough, autolinks, fenced code with syntax highlighting, heading anchors, hidden YAML front matter
- Relative links open the target file (Markdown targets open in the editor), `#anchors` scroll in place, external links open in the browser
- Relative images resolve against the document folder (or the workspace root for `/paths`)
- `⌘S` saves from inside the rendered view

## Install

Build a `.vsix` and install it into either editor:

```bash
npm install
npm run package
```

```bash
code --install-extension md-reader-0.4.0.vsix --force
```

Reload the window afterwards.

**If you use VS Code profiles**, a CLI install lands in the default profile only, and
the extension will be invisible in every other profile. Install into each one by name:

```bash
code --profile "Backstage" --install-extension md-reader-0.4.0.vsix --force
```

Profile names come from `userDataProfiles` in
`~/Library/Application Support/Code/User/globalStorage/storage.json`.

## Settings

- `mdReader.brightText` (default `true`): draws document text at Cursor's `#F0F0F0` on dark themes instead of the theme's editor foreground (`#CCCCCC` in Dark Modern). Light and high-contrast themes always use the theme's own colour.
- `mdReader.contentWidth` (default `800`): width in pixels of the centred column.
- `mdReader.hideEditorTypePicker` (default `true`): hides the editor-type dropdown in the breadcrumb bar so only the Preview / Markdown buttons remain. Sets `breadcrumbs.showEditorType` to `false` for the active profile, which affects all file types.
- `mdReader.hideBuiltInMarkdownEditors` (default `true`): hides VS Code's built-in Markdown Preview and Markdown Editor from the picker via `workbench.editor.hiddenEditorTypes`.
- `mdReader.hideBuiltInPreviewButtons` (default `true`): hide the built-in "Open Preview to the Side" / "Open as Preview" buttons. The built-in commands remain in the Command Palette.
- `markdown.preview.fontFamily`, `markdown.preview.fontSize`, `markdown.preview.lineHeight`: honoured when you set them explicitly; otherwise the Cursor defaults (14px, line height 1.4, workbench font) apply.

The breadcrumb bar shows an "MD Reader" dropdown when the preview is active (VS Code's editor-type picker); use it or **Reopen Editor With...** to switch to the built-in preview for a single file.

Not recommended inside Cursor itself: Cursor already has a native Markdown editor that competes for `.md` files.

To make `.md` files open in the text editor by default again while keeping the
toggle buttons:

```json
"workbench.editorAssociations": { "*.md": "default" }
```

## Editing changes formatting

Saving from the rendered view rewrites the file from the document model, so
formatting is normalized: soft-wrapped paragraphs are joined onto one line and
table delimiter rows become `| --- |`. Content is preserved, including front
matter, code fences, tables, task lists and inline HTML such as `<kbd>`. If you
need byte-exact control over the source, switch to **Markdown** and edit there.

## Development

```bash
npm run watch      # rebuild on change
npm run typecheck  # tsc
npm test           # vitest unit tests
```

Press **F5** ("Run Extension") to launch an Extension Development Host.
