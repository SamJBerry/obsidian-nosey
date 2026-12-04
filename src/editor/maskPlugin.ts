import { syntaxTree } from '@codemirror/language';
import { EditorState, Extension, Line, RangeSetBuilder } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView, PluginValue, ViewPlugin, ViewUpdate } from '@codemirror/view';
import { editorLivePreviewField } from 'obsidian';
import { findSpans, Range } from '../matcher';
import { NoseyEditorConfig, noseyConfig } from './config';

// Obsidian's markdown parser names syntax nodes after HyperMD token classes.
// These match lines inside fenced/indented code blocks and display math, which
// are never masked. Verified against Obsidian 1.15.1.
const EXCLUDED_LINE_NODE = /HyperMD-codeblock|hmd-codeblock|hmd-indented-code|HyperMD-math/;
// Inline math (`$…$`) tokens; delimiters inside them are ignored.
const MATH_NODE = /math/;

const MASK = Decoration.mark({
  class: 'nosey-cm-span',
  // Spellcheck squiggles would trace the hidden words.
  attributes: { spellcheck: 'false' },
});
const HIDE_DELIMITER = Decoration.replace({});

export function createEditorExtensions(config: NoseyEditorConfig): Extension[] {
  return [noseyConfig.of(config), maskPlugin];
}

class MaskPluginValue implements PluginValue {
  decorations: DecorationSet;

  constructor(view: EditorView) {
    this.decorations = buildDecorations(view);
  }

  update(update: ViewUpdate): void {
    if (needsRebuild(update)) {
      this.decorations = buildDecorations(update.view);
    }
  }
}

const maskPlugin = ViewPlugin.fromClass(MaskPluginValue, {
  decorations: (value) => value.decorations,
});

function needsRebuild(update: ViewUpdate): boolean {
  const { state, startState } = update;
  return (
    update.docChanged ||
    update.viewportChanged ||
    update.selectionSet ||
    update.focusChanged ||
    state.facet(noseyConfig) !== startState.facet(noseyConfig) ||
    isLivePreview(state) !== isLivePreview(startState) ||
    syntaxTree(state) !== syntaxTree(startState)
  );
}

function isLivePreview(state: EditorState): boolean {
  return state.field(editorLivePreviewField, false) ?? false;
}

function buildDecorations(view: EditorView): DecorationSet {
  const { state } = view;
  const config = state.facet(noseyConfig);
  const livePreview = isLivePreview(state);
  if (!config || !(livePreview ? config.livePreview : config.source)) {
    return Decoration.none;
  }

  // Raw text is only shown to someone typing in this editor: an unfocused
  // editor (just opened, or another pane/app in front) keeps everything masked.
  const selections = view.hasFocus ? state.selection.ranges : [];
  const builder = new RangeSetBuilder<Decoration>();
  let lastLine = 0;

  for (const { from, to } of view.visibleRanges) {
    for (let pos = from; pos <= to; ) {
      const line = state.doc.lineAt(pos);
      pos = line.to + 1;
      // Visible ranges can share a line around folds; RangeSetBuilder needs ascending order.
      if (line.number <= lastLine) continue;
      lastLine = line.number;
      if (!line.text.includes(config.open)) continue;

      const { excluded, opaque } = scanLine(state, line);
      if (excluded) continue;

      for (const span of findSpans(line.text, config, { inlineCode: true, opaque })) {
        const spanFrom = line.from + span.from;
        const spanTo = line.from + span.to;
        // Touching counts, so a cursor right next to a span reveals it.
        if (selections.some((r) => r.from <= spanTo && r.to >= spanFrom)) continue;

        const contentFrom = line.from + span.contentFrom;
        const contentTo = line.from + span.contentTo;
        if (livePreview) builder.add(spanFrom, contentFrom, HIDE_DELIMITER);
        builder.add(contentFrom, contentTo, MASK);
        if (livePreview) builder.add(contentTo, spanTo, HIDE_DELIMITER);
      }
    }
  }
  return builder.finish();
}

/**
 * Reads the syntax tree for one line. If the tree hasn't been parsed this far
 * yet the line is treated as plain text, so it is masked rather than shown.
 */
function scanLine(state: EditorState, line: Line): { excluded: boolean; opaque: Range[] } {
  const opaque: Range[] = [];
  let excluded = false;
  syntaxTree(state).iterate({
    from: line.from,
    to: line.to,
    enter: (node) => {
      if (excluded) return false;
      if (EXCLUDED_LINE_NODE.test(node.name)) {
        excluded = true;
        return false;
      }
      if (MATH_NODE.test(node.name)) {
        opaque.push([Math.max(node.from, line.from) - line.from, Math.min(node.to, line.to) - line.from]);
      }
      return undefined;
    },
  });
  return { excluded, opaque };
}
