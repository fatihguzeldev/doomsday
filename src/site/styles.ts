import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const styles = ['base', 'shell', 'hero', 'timeline', 'reader', 'search']
  .map((name) => readFileSync(`src/styles/${name}.css`, 'utf8'))
  .join('\n');
export const styleVersion = createHash('sha256').update(styles).digest('hex').slice(0, 12);
