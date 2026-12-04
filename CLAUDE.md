# Nosey Block: development context

## What it is

An Obsidian plugin that visually hides text wrapped in delimiters (`||secret||` by default) using blur, a redaction bar or password dots. **Visual only**: notes stay plain text, nothing is encrypted. Its users are protecting against shoulder-surfing and screen shares, so when in doubt, fail closed (mask rather than show).

## Architecture

- One pure matcher (`src/matcher.ts`) decides what a span is. Both views use it, so they agree.
- **Editor (Live Preview / Source):** a CodeMirror 6 `ViewPlugin` adds a mark decoration over each span's content, plus replace decorations that hide the delimiters in Live Preview only.
- **Reading view:** a `MarkdownPostProcessor` flattens rendered blocks into text segments, runs the matcher, and wraps each match in `span.nosey-span`.
- **Masking is pure CSS** keyed off classes on `<body>` (`nosey-method-*`, `nosey-reveal-all`, `nosey-hover-reveal`). Changing style, hover or reveal-all never re-renders anything. `styles.css` documents the shared "is masked" selector.
- **No click interception in the editor:** masked text has `pointer-events: none`, so a click falls through to the line, CodeMirror places the cursor, and the span reveals because the selection touches it. In Reading view, the children of a masked span have `pointer-events: none`, so links inside can't be clicked, middle-clicked or hover-previewed until the span is revealed.

## Key files

| File | Purpose |
|---|---|
| `src/main.ts` | Lifecycle, applying settings live, reveal-all (command + ribbon), window tracking for body classes |
| `src/types.ts` | Settings interface, defaults, method labels |
| `src/settings.ts` | Settings tab (`display()`; delimiters commit on `change`, not per keystroke) |
| `src/matcher.ts` | `findSpans`, `codeSpanRanges`, `isValidDelimiter`. Pure, no Obsidian or DOM imports |
| `src/editor/config.ts` | `noseyConfig` facet: the settings snapshot the editor reads |
| `src/editor/maskPlugin.ts` | CM6 `ViewPlugin`: decorations, code/math line exclusion, focus-gated reveal |
| `src/reading/segments.ts` | Rendered DOM → text segments, with opaque placeholders for code, images, math and embeds |
| `src/reading/wrap.ts` | Wraps one match in a span, splitting partly covered inline elements |
| `src/reading/postProcessor.ts` | Reading view entry point and the click/auxclick/mouseover handlers on each span |
| `src/dom/bodyClasses.ts` | Body class names and how they're applied |
| `styles.css` | All masking styles |

## Matching rules

- Pairing goes left to right: the first opening delimiter pairs with the next closing one **on the same line**. No nesting; an empty pair (`||||`) is literal.
- Delimiters inside CommonMark backtick code spans, code blocks and math are ignored. In Reading view, a delimiter must sit inside one text node (`canDelimit`).
- Matching uses `indexOf`, not a regex, so delimiters need no escaping (and the iOS-incompatible regex lookbehind lint rule never applies).

## Applying settings live

| Change | Mechanism |
|---|---|
| Masking style, hover, reveal-all | Body classes only |
| Live Preview / Source toggle | Replace `editorExtensions[0]` (the `noseyConfig` facet) in the registered array, then `workspace.updateOptions()` |
| Delimiters | Both of the above, plus `previewMode.rerender(true)` on every `MarkdownView` |
| Reading view toggle | `previewMode.rerender(true)` on every `MarkdownView` |

## Obsidian internals relied on (verified on Obsidian 1.15.1)

- **Syntax-tree node names** (HyperMD token classes): lines are excluded if a node name matches `/HyperMD-codeblock|hmd-codeblock|hmd-indented-code|HyperMD-math/`, and inline math is any node name containing `math`. Both regexes live at the top of `src/editor/maskPlugin.ts`.
- **Link handling:** Obsidian opens Live Preview links only when the target is inside `.cm-underline`, and its Reading-view link handlers are delegated on the container. That's why `pointer-events: none` (editor) and `stopPropagation` on the span (Reading view) are enough.
- **PDF export** prints the window that requested it, so body classes apply.
- **Fallback if editor clicks regress:** if a click on masked text stops landing the cursor in or next to the span, add a window-level capture-phase `mousedown`/`click` guard that places the cursor itself and swallows the click.

## Build, lint, release

```bash
npm install
npm run build    # tsc --noEmit, then production esbuild into build/
npm run dev      # watch mode
npm run lint     # eslint-plugin-obsidianmd (run from the repo root so manifest/LICENSE are checked)
```

- `@codemirror/state` and `@codemirror/view` are pinned to exactly the versions `obsidian` declares as peers. Bump them together with `obsidian`.
- `minAppVersion` is 1.5.0, so the settings tab uses `display()`. The declarative `getSettingDefinitions()` (1.13+) rule is turned off in `eslint.config.mjs` rather than writing the tab twice.
- Don't use `instanceof`/`.instanceOf()` on DOM nodes: one is unsafe across popouts before 1.16, the other is deprecated from 1.16. Rely on duck typing instead.
- Release: `npm version patch|minor|major` and then `git push --follow-tags`; the workflow drafts a GitHub release (see README).

## Testing

There are no automated tests, by decision. Run this checklist in a test vault (symlink `build/` to `.obsidian/plugins/nosey-block`):

**Settings**
- [ ] The plugin loads; the settings tab is in sentence case
- [ ] An empty delimiter shows a Notice and reverts
- [ ] Every setting applies to open notes without reopening them

**Live Preview / Source**
- [ ] Live Preview hides the delimiters and masks the content; Source keeps the delimiters and masks the content (Source toggle on)
- [ ] Cursor next to or inside a span, a selection over it, Cmd+A and multiple cursors reveal it raw, but only while the editor is focused
- [ ] Opening a note with a span on line 1 shows it masked
- [ ] **Clicking masked text places the cursor and reveals the span** (works without the fallback guard as of v1; if this fails after an Obsidian update, see "Fallback if editor clicks regress")
- [ ] Clicking a masked link reveals it and doesn't navigate; Cmd-hover on it shows no page preview
- [ ] Nothing is masked in fenced code, indented code, inline code, `$…$` or `$$…$$`
- [ ] `||||` and spans that would cross a line are left alone
- [ ] Blur, bar and dots each look right in light and dark themes; no spellcheck squiggles on masked text

**Reading view**
- [ ] Spans with bold, links and tags inside are fully masked
- [ ] A hidden link reveals on the first click and opens on the second; middle-click and hover preview are blocked while it's hidden
- [ ] A click on revealed plain text hides it again; selecting revealed text doesn't
- [ ] `||a<br>b||` (with a line break) is not hidden; code blocks, math and tables are untouched; `\|\|x\|\|` in a table cell is hidden
- [ ] Embeds, hover previews, Canvas cards and Live Preview callouts/tables are masked
- [ ] PDF export is masked

**Reveal all / windows / lifecycle**
- [ ] Reveal-all starts off after a restart; the ribbon icon switches between eye-off and eye
- [ ] Turning reveal-all off re-hides spans revealed by clicking
- [ ] A popout window masks and toggles the same way
- [ ] Reveal on hover works with a mouse and does nothing on touch
- [ ] Disabling the plugin restores the raw `||` text everywhere
- [ ] Mobile (iOS and Android): tap to reveal in Reading view; a tap in Live Preview doesn't open a masked link
