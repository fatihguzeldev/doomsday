import { readFileSync } from 'node:fs';

export function read<T>(file: string): T {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (cause) {
    throw new Error(`Cannot read ${file}`, { cause });
  }
}
