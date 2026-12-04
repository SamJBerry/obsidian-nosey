// Reading view hands the post-processor rendered HTML, where `||**bold**||`
// is several DOM nodes. A segment flattens one run of inline content (a line
// of a paragraph, a list item, a table cell…) back into a string the matcher
// can search, remembering which text node each character came from.

/** Stands in for an element whose content is never searched (inline code, images…). */
const OPAQUE_CHAR = '￼';

export interface Piece {
  node: Text;
  /** Offset of the node's first character in the segment text. */
  start: number;
  end: number;
}

export interface Segment {
  text: string;
  pieces: Piece[];
}

type Kind = 'break' | 'skip' | 'opaque' | 'block' | 'inline';

// Spans never cross these; their contents form segments of their own.
const BLOCK_TAGS = new Set([
  'P', 'LI', 'UL', 'OL', 'DL', 'DT', 'DD', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'DIV', 'BLOCKQUOTE',
  'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TD', 'TH', 'DETAILS', 'SUMMARY', 'SECTION', 'FIGURE',
  'FIGCAPTION', 'HR',
]);
// Code blocks, frontmatter and scripts: never searched, and they end the segment.
const SKIP_TAGS = new Set(['PRE', 'IFRAME', 'SCRIPT', 'STYLE', 'TEMPLATE']);
// Never searched, but can sit inside a span and get hidden with it.
const OPAQUE_TAGS = new Set(['CODE', 'KBD', 'IMG', 'INPUT', 'BUTTON', 'VIDEO', 'AUDIO', 'MJX-CONTAINER', 'svg']);
// Rendered math, embeds (rendered separately, with their own post-processor
// run) and spans this plugin already made.
const OPAQUE_CLASSES = ['math', 'internal-embed', 'nosey-span'];

export function collectSegments(root: HTMLElement): Segment[] {
  const segments: Segment[] = [];
  let current: Segment = { text: '', pieces: [] };

  const flush = (): void => {
    if (current.pieces.length > 0) segments.push(current);
    current = { text: '', pieces: [] };
  };

  const walk = (parent: Node): void => {
    for (let child = parent.firstChild; child; child = child.nextSibling) {
      if (child.nodeType === Node.TEXT_NODE) {
        const node = child as Text;
        const start = current.text.length;
        current.text += node.data;
        current.pieces.push({ node, start, end: current.text.length });
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;

      const element = child as Element;
      switch (classify(element)) {
        case 'break':
        case 'skip':
          flush();
          break;
        case 'opaque':
          current.text += OPAQUE_CHAR;
          break;
        case 'block':
          flush();
          walk(element);
          flush();
          break;
        case 'inline':
          walk(element);
          break;
      }
    }
  };

  walk(root);
  flush();
  return segments;
}

function classify(element: Element): Kind {
  const tag = element.tagName;
  if (tag === 'BR') return 'break';
  if (SKIP_TAGS.has(tag) || element.classList.contains('math-block')) return 'skip';
  if (OPAQUE_TAGS.has(tag) || OPAQUE_CLASSES.some((cls) => element.classList.contains(cls))) return 'opaque';
  if (BLOCK_TAGS.has(tag)) return 'block';
  return 'inline';
}

/** The piece wholly containing [from, from + length), if any. */
export function pieceContaining(segment: Segment, from: number, length: number): Piece | undefined {
  return segment.pieces.find((piece) => piece.start <= from && from + length <= piece.end);
}
