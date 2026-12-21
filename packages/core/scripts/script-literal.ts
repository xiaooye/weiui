/** A JSON literal embedded in generated JavaScript, including inline module scripts.
 * Keep HTML's parser from treating a string value as the end of the script. */
export function scriptLiteral(value: unknown): string {
  return JSON.stringify(value)?.replace(/</g, "\\u003c");
}
