// Finds `||hidden||` spans in a piece of text. Pure (no Obsidian or DOM), so the
// editor and Reading view hide exactly the same spans.

export interface Delimiters {
  open: string;
  close: string;
}

/** Offsets into the searched text. `to` is the end of the closing delimiter. */
export interface SpanMatch {
  from: number;
  contentFrom: number;
  contentTo: number;
  to: number;
}

/** Half-open [from, to) range that delimiters may not overlap. */
export type Range = readonly [number, number];

export interface FindOptions {
  /** Treat CommonMark backtick code spans as opaque. Set for raw markdown. */
  inlineCode: boolean;
  /** Extra opaque ranges, such as inline math in the editor. */
  opaque?: ReadonlyArray<Range>;
  /** Extra veto on a delimiter position (Reading view: it must sit inside one text node). */
  canDelimit?: (from: number, to: number) => boolean;
}

/** A delimiter must be non-empty and fit on one line, because spans never cross lines. */
export function isValidDelimiter(value: string): boolean {
  return value.length > 0 && !/[\r\n]/.test(value);
}

/**
 * Pairs delimiters left to right, never across a line break: the first opening
 * delimiter pairs with the next closing one on the same line. Spans don't nest,
 * and an empty pair (`||||`) is left as literal text.
 */
export function findSpans(text: string, delimiters: Delimiters, options: FindOptions): SpanMatch[] {
  const blocked = [...(options.inlineCode ? codeSpanRanges(text) : []), ...(options.opaque ?? [])];
  const isFree = (from: number, to: number): boolean =>
    !blocked.some(([a, b]) => from < b && to > a) && (options.canDelimit?.(from, to) ?? true);

  const { open, close } = delimiters;
  const spans: SpanMatch[] = [];
  let pos = 0;
  while (pos < text.length) {
    const from = nextDelimiter(text, open, pos, text.length, isFree);
    if (from < 0) break;

    const contentFrom = from + open.length;
    const newline = text.indexOf('\n', contentFrom);
    const lineEnd = newline < 0 ? text.length : newline;
    const contentTo = nextDelimiter(text, close, contentFrom, lineEnd, isFree);

    if (contentTo < 0) {
      // No closing delimiter on this line, so no later opening one can pair either.
      pos = lineEnd + 1;
    } else if (contentTo === contentFrom) {
      pos = contentTo + close.length;
    } else {
      const to = contentTo + close.length;
      spans.push({ from, contentFrom, contentTo, to });
      pos = to;
    }
  }
  return spans;
}

/** Index of the next free `delimiter` that ends at or before `limit`, or -1. */
function nextDelimiter(
  text: string,
  delimiter: string,
  start: number,
  limit: number,
  isFree: (from: number, to: number) => boolean
): number {
  for (let i = text.indexOf(delimiter, start); i >= 0; i = text.indexOf(delimiter, i + 1)) {
    if (i + delimiter.length > limit) return -1;
    if (isFree(i, i + delimiter.length)) return i;
  }
  return -1;
}

/**
 * Ranges covered by backtick code spans, following CommonMark: a run of N
 * backticks opens a span that closes at the next run of exactly N backticks;
 * an unmatched run is literal. A backslash escapes the character after it.
 */
export function codeSpanRanges(text: string): Range[] {
  const ranges: Range[] = [];
  let i = 0;
  while (i < text.length) {
    if (text[i] === '\\') {
      i += 2;
      continue;
    }
    if (text[i] !== '`') {
      i++;
      continue;
    }
    const start = i;
    i = endOfRun(text, i);
    const length = i - start;

    // Backslashes don't escape inside a code span, so scan runs directly.
    for (let j = text.indexOf('`', i); j >= 0; j = text.indexOf('`', j)) {
      const runEnd = endOfRun(text, j);
      if (runEnd - j === length) {
        ranges.push([start, runEnd]);
        i = runEnd;
        break;
      }
      j = runEnd;
    }
  }
  return ranges;
}

function endOfRun(text: string, i: number): number {
  while (text[i] === '`') i++;
  return i;
}
