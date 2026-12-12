export type SearchRecord = {
  id: string;
  title: string;
  period: string;
  world: string;
  summary: string;
  text: string;
  connections?: Record<string, string>;
};

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ı', 'i')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

function words(text: string) {
  const joined = text.replace(/([\p{L}\p{N}])['’.\p{Pd}](?=[\p{L}\p{N}])/gu, '$1');
  return [...new Set(normalize(text + ' ' + joined).split(' '))];
}

export function indexSearch(records: SearchRecord[]) {
  return records.map((record) => {
    const title = normalize(record.title);
    const details = [record.title, record.period, record.world, record.summary, record.text].join(
      ' ',
    );
    const story = words(details);
    return {
      record,
      title,
      compact: title.replaceAll(' ', ''),
      names: title.split(' '),
      words: story,
      connections: Object.entries(record.connections ?? {}).map(([from, text]) => ({
        from,
        words: [...story, ...words(text)],
      })),
    };
  });
}

function oneEdit(left: string, right: string) {
  if (Math.abs(left.length - right.length) > 1) return false;
  if (left.length > right.length) [left, right] = [right, left];
  let at = 0;
  while (at < left.length && left[at] === right[at]) at++;
  if (left.length < right.length) return left.slice(at) === right.slice(at + 1);
  return (
    left.slice(at + 1) === right.slice(at + 1) ||
    (left[at] === right[at + 1] &&
      left[at + 1] === right[at] &&
      left.slice(at + 2) === right.slice(at + 2))
  );
}

export function rankSearch(
  index: ReturnType<typeof indexSearch>,
  rawQuery: string,
): (SearchRecord & { connection?: string })[] {
  const query = normalize(rawQuery);
  if (!query) return [];
  const compact = query.replaceAll(' ', '');
  const terms = query.split(' ');
  // Some scripts do not use spaces to mark the start of a word.
  const continuous = /[\p{Script=Han}\p{Script=Thai}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(
    query,
  );
  const matches = (words: string[], fuzzy = false) =>
    terms.every((term) =>
      words.some(
        (word) =>
          (continuous ? word.includes(term) : word.startsWith(term)) ||
          (fuzzy && Math.min(term.length, word.length) >= 4 && oneEdit(term, word)),
      ),
    );
  const ranked = index.flatMap((entry) => {
    let score: number;
    if (entry.title === query || entry.title === 'the ' + query || entry.compact === compact)
      score = 0;
    else if (entry.title.startsWith(query) || entry.compact.startsWith(compact)) score = 1;
    else if (entry.title.includes(query) || entry.compact.includes(compact) || matches(entry.names))
      score = 2;
    else if (matches(entry.names, true)) score = 3;
    else {
      // Prefer the story itself. A detail unique to a connection should open that panel.
      for (const fuzzy of [false, true]) {
        score = fuzzy ? 5 : 4;
        if (matches(entry.words, fuzzy)) return [{ record: entry.record, score }];
        const pair = entry.connections.find((pair) => matches(pair.words, fuzzy));
        if (pair) return [{ record: { ...entry.record, connection: pair.from }, score }];
      }
      return [];
    }
    return [{ record: entry.record, score }];
  });
  return ranked.sort((left, right) => left.score - right.score).map((entry) => entry.record);
}
