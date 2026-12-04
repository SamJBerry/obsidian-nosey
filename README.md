# Nosey Block

Hide parts of your notes from people looking at your screen. Wrap text in `||` and Nosey Block blurs it, covers it with a redaction bar, or shows it as password dots, until you choose to reveal it.

```markdown
Door code is ||4821||, and the spare key is with ||[[Alex]]||.
```

**Nosey Block is visual only.** It changes what is drawn on screen, not what is stored: your notes stay plain markdown, readable by anything that opens the file, syncs it, or searches it. It is for shoulder-surfers, screen shares and recordings, not for secrets that must be encrypted.

## Features

- Three masking styles: **blur**, **redaction bar** and **password dots**. All keep the text's length.
- Works in Reading view, Live Preview and Source mode, each switched on or off separately.
- Formatting and links inside a hidden span are hidden too: `||**bold** [[link]]||`.
- **Reveal in place**:
  - In Reading view, click a hidden span to show it and click again to hide it. A hidden link reveals on the first click and opens on the second.
  - In the editor, put the cursor in a span (or select across it) to see and edit the raw text. It is masked again as soon as the cursor leaves or the editor loses focus.
  - Optionally, reveal on hover.
- **Toggle reveal all**: one command (and ribbon icon) shows every hidden span. Turning it off hides everything again, including spans you revealed one by one. It always starts off when Obsidian starts.
- Embeds, hover previews, Canvas cards, popout windows and PDF export are masked too.
- Works on desktop and mobile.

## Usage

Wrap text in the delimiters, `||` by default:

| Markdown | Result |
|---|---|
| `PIN: \|\|4821\|\|` | PIN: ████ |
| `\|\|**Project Falcon** ships in May\|\|` | ██████████████████████ |
| `` `a \|\| b` `` | Unchanged: code is never hidden |

Rules:
- A span opens and closes on the same line. It never crosses a line break.
- Spans don't nest, and an empty pair (`||||`) is left alone.
- Text inside inline code, code blocks and math (`$…$`, `$$…$$`) is never hidden, so `$||x||$` stays a norm.
- To show a literal `||` outside code, put it in backticks.

## Settings

| Setting | Default | Description |
|---|---|---|
| Masking style | Blur | Blur, redaction bar or password dots |
| Reveal on hover | Off | Show hidden text while the pointer is over it. No effect on touch screens. |
| Opening delimiter | `\|\|` | Marks the start of hidden text |
| Closing delimiter | `\|\|` | Marks the end of hidden text |
| Reading view | On | Hide text in Reading view, embeds, hover previews, Canvas and PDF export |
| Live Preview | On | Hide text while editing in Live Preview |
| Source mode | Off | Hide text while editing in Source mode |

Changing the delimiters does **not** rewrite your notes: text wrapped in the old delimiters becomes visible.

## Commands

| Command | Description |
|---|---|
| Toggle reveal all | Show every hidden span, or hide them all again. Assign it a hotkey in Settings → Hotkeys. Also on the ribbon (eye icon). |

## Known limitations

Nosey Block only changes how notes are drawn in the note views. Hidden text still appears as plain text in:

- **Search** results, **Backlinks** and **Outgoing links** context snippets, and the **Outline** pane (if a heading contains hidden text)
- **Properties** (frontmatter), file names, and the Graph view
- The **text layer of an exported PDF**: the text looks masked but can still be selected or copied
- Copy and paste, find-in-note, and screen readers

Also:
- **Tables:** `|` separates table cells, so `||` inside a table breaks the table. Write `\|\|secret\|\|` in table cells, or choose delimiters without `|`.
- In Live Preview, **tables and callouts** are rendered like Reading view, so they follow the **Reading view** setting, and clicking a hidden span in them reveals it rather than starting an edit.
- After changing the **delimiters**, embeds inside Live Preview and Canvas cards update the next time they render (reopen the note).
- In Reading view, escaped (`\|\|`) or HTML-entity delimiters count as delimiters, because they render as `||`. In the editor they don't.

## Installation

### Manual

1. Download `main.js`, `manifest.json` and `styles.css` from the latest release.
2. Copy them into `<vault>/.obsidian/plugins/nosey-block/`.
3. Reload Obsidian and enable **Nosey Block** in Settings → Community plugins.

## Development

```bash
npm install
npm run dev      # Watch mode (esbuild only, no typecheck)
npm run build    # Typecheck and production build
npm run lint     # eslint-plugin-obsidianmd: the checks the community review runs
```

Both builds write to `build/`, which is a complete plugin folder. CI lints and builds every push to `main` and every pull request, and uploads `build/` as an artifact. To test in a vault, symlink it in place of the plugin folder:

```bash
ln -s "$PWD/build" /path/to/vault/.obsidian/plugins/nosey-block
```

Obsidian saves the plugin's settings as `data.json` in that folder, so with the symlink they live in `build/data.json`.

### Releasing

1. If the release needs a newer Obsidian, raise `minAppVersion` in `manifest.json` and commit it.
2. Run `npm version patch` (or `minor` / `major`). This updates `package.json`, `manifest.json` and `versions.json`, commits them, and tags the bare version (for example `0.1.0`). Obsidian requires the tag to match the manifest version exactly, with no `v` prefix.
3. Run `git push --follow-tags`.
4. The release workflow builds the plugin and creates a draft GitHub release with `main.js`, `manifest.json` and `styles.css` attached. Review the notes, then publish it.

## License

[MIT](LICENSE)
