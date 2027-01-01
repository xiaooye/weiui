/**
 * `text` cut into sentences: `Intl.Segmenter` where the platform has one, else after `.`, `!`,
 * `?`, `。`, `！`, `？` followed by a space or the end, and after every line break. Each sentence
 * keeps its trailing space.
 */
export function sentencesOf(text: string, locale: string): string[] {
  const Segmenter = (
    Intl as unknown as {
      Segmenter?: new (
        locale: string,
        options: { granularity: "sentence" },
      ) => { segment(input: string): Iterable<{ segment: string }> };
    }
  ).Segmenter;
  if (typeof Segmenter === "function") {
    const sentences: string[] = [];
    for (const { segment } of new Segmenter(locale, { granularity: "sentence" }).segment(text))
      sentences.push(segment);
    return sentences;
  }
  const sentences: string[] = [];
  const terminal = /[.!?\u3002\uFF01\uFF1F]/;
  let start = 0;
  const cut = (end: number) => {
    sentences.push(text.slice(start, end));
    start = end;
  };
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index] as string;
    if (character === "\n") {
      cut(index + 1);
      continue;
    }
    if (!terminal.test(character)) continue;
    let end = index + 1;
    while (end < text.length && terminal.test(text[end] as string)) end += 1;
    if (end < text.length && !/\s/.test(text[end] as string)) {
      index = end - 1;
      continue;
    }
    while (end < text.length && /[ \t]/.test(text[end] as string)) end += 1;
    cut(end);
    index = end - 1;
  }
  if (start < text.length) sentences.push(text.slice(start));
  return sentences;
}
