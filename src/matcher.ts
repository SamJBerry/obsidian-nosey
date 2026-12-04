/** A delimiter must be non-empty and fit on one line, because spans never cross lines. */
export function isValidDelimiter(value: string): boolean {
  return value.length > 0 && !/[\r\n]/.test(value);
}
