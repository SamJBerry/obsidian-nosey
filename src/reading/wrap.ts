import { Delimiters, SpanMatch } from '../matcher';
import { pieceContaining, Segment } from './segments';

/**
 * Moves everything between a match's delimiters into a new `span.nosey-span`
 * and deletes the delimiter text. Inline elements the span only partly covers
 * (a link or bold run that starts outside it) are split, and the clone keeps
 * its attributes, so links inside a span still work.
 *
 * Callers must wrap a segment's matches right to left: splitting keeps the
 * left part of a text node in the original node, so earlier offsets stay valid.
 */
export function wrapMatch(root: HTMLElement, segment: Segment, match: SpanMatch, delimiters: Delimiters): HTMLElement {
  const openPiece = pieceContaining(segment, match.from, delimiters.open.length);
  const closePiece = pieceContaining(segment, match.contentTo, delimiters.close.length);
  if (!openPiece || !closePiece) {
    // findSpans was given canDelimit, so this means the segment is stale.
    throw new Error(`Nosey Block: delimiter at ${match.from}–${match.to} is not inside one text node`);
  }

  // Close first: if both delimiters share a node, the open stays in its left part.
  const closeToken = closePiece.node.splitText(match.contentTo - closePiece.start);
  closeToken.splitText(delimiters.close.length);
  const openToken = openPiece.node.splitText(match.from - openPiece.start);
  openToken.splitText(delimiters.open.length);

  const range = root.doc.createRange();
  range.setStartAfter(openToken);
  range.setEndBefore(closeToken);
  const span = createSpan({ cls: 'nosey-span' });
  span.append(range.extractContents());
  // extractContents collapses the range between the halves of anything it split.
  range.insertNode(span);

  removeToken(openToken, root);
  removeToken(closeToken, root);
  return span;
}

/** Deletes a delimiter's text node and any inline wrapper it leaves empty, e.g. `<em></em>`. */
function removeToken(token: Text, root: HTMLElement): void {
  let parent = token.parentElement;
  token.remove();
  while (parent && parent !== root && isEmpty(parent)) {
    const next = parent.parentElement;
    parent.remove();
    parent = next;
  }
}

function isEmpty(element: Element): boolean {
  return Array.from(element.childNodes).every((node) => node.nodeType === Node.TEXT_NODE && (node as Text).data === '');
}
