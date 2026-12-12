import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const styles = ['base', 'shell', 'hero', 'timeline', 'reader', 'connections', 'search']
  .map((name) => readFileSync(`src/styles/${name}.css`, 'utf8'))
  .join('\n');
export const styleVersion = createHash('sha256').update(styles).digest('hex').slice(0, 12);

// Put the entire module tree under one URL version so relative imports stay together.
export const clientSource = fileURLToPath(new URL('../client/', import.meta.url));
const digest = createHash('sha256');
for (const file of readdirSync(clientSource, { recursive: true, encoding: 'utf8' }).sort()) {
  if (file.endsWith('.js')) digest.update(file).update(readFileSync(join(clientSource, file)));
}
export const clientPath = 'client/' + digest.digest('hex').slice(0, 12);
