export function escape(text: string) {
  return text.replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c]!,
  );
}

export type Segment = { text: string; target?: string };

// Keep the linked phrase in the translation, independent of word order or inflections.
export function segments(paragraph: string): Segment[] {
  const parts: Segment[] = [];
  let from = 0;
  for (const match of paragraph.matchAll(/\[\[(@?[a-z0-9-]+)\|([^[\]|]+)\]\]/g)) {
    const [token, target, text] = match;
    if (match.index > from) parts.push({ text: paragraph.slice(from, match.index) });
    parts.push({ target, text });
    from = match.index + token.length;
  }
  if (from < paragraph.length) parts.push({ text: paragraph.slice(from) });
  if (parts.some((part) => !part.text || /\[\[|\]\]/.test(part.text)))
    throw new Error(`Malformed link in ${paragraph}`);
  return parts;
}

export function plainText(paragraph: string) {
  return segments(paragraph)
    .map((part) => part.text)
    .join('');
}
