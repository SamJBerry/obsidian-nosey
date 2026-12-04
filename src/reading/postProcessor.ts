import { MarkdownPostProcessor } from 'obsidian';
import { Delimiters, findSpans } from '../matcher';
import { NoseySettings } from '../types';
import { collectSegments, pieceContaining } from './segments';
import { wrapMatch } from './wrap';

/** Elements inside a revealed span that should keep their own click behaviour. */
const ACTIONABLE = 'a, .tag, img, video, .internal-embed';

/**
 * Hides `||spans||` in rendered markdown: Reading view, embeds, hover previews,
 * Canvas cards, PDF export, and Live Preview's rendered tables and callouts.
 */
export function createPostProcessor(getSettings: () => NoseySettings): MarkdownPostProcessor {
  return (el) => {
    const settings = getSettings();
    if (!settings.readingView) return;
    if (!el.textContent?.includes(settings.openDelimiter)) return;

    const delimiters: Delimiters = { open: settings.openDelimiter, close: settings.closeDelimiter };
    for (const segment of collectSegments(el)) {
      if (!segment.text.includes(delimiters.open)) continue;
      // A delimiter split across elements (`*|*|`) is not a delimiter.
      const canDelimit = (from: number, to: number): boolean => pieceContaining(segment, from, to - from) !== undefined;
      const matches = findSpans(segment.text, delimiters, { inlineCode: false, canDelimit });
      for (let i = matches.length - 1; i >= 0; i--) {
        attachHandlers(wrapMatch(el, segment, matches[i], delimiters));
      }
    }
  };
}

function attachHandlers(span: HTMLElement): void {
  span.addEventListener('click', (evt) => onClick(span, evt));
  // A hidden span inside a link must not open it (middle-click) or preview it (hover).
  span.addEventListener('auxclick', (evt) => {
    if (isMasked(span)) block(evt);
  });
  span.addEventListener('mouseover', (evt) => {
    if (isMasked(span)) evt.stopPropagation();
  });
}

function onClick(span: HTMLElement, evt: MouseEvent): void {
  if (span.doc.body.hasClass('nosey-reveal-all')) return;

  if (span.hasClass('is-revealed')) {
    // Mouse events always target an Element (never a Text node).
    const target = evt.target as Element | null;
    if (target?.closest(ACTIONABLE)) return;
    const selection = span.win.getSelection();
    // Selecting revealed text shouldn't hide it again.
    if (selection && !selection.isCollapsed && selection.containsNode(span, true)) return;
    span.removeClass('is-revealed');
    return;
  }

  // While masked, CSS routes every click to the span itself, so this click
  // can't have been meant for a link inside it; stop links around it too.
  block(evt);
  span.addClass('is-revealed');
}

function isMasked(span: HTMLElement): boolean {
  return !span.hasClass('is-revealed') && !span.doc.body.hasClass('nosey-reveal-all');
}

function block(evt: Event): void {
  evt.preventDefault();
  evt.stopPropagation();
}
