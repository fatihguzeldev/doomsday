import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

await test('a contributor can start small and add stories without overwriting work', () => {
  const dir = mkdtempSync(join(tmpdir(), 'doomsday-translation-'));
  const script = fileURLToPath(new URL('../scripts/translate.js', import.meta.url));
  const run = (...args: string[]) =>
    execFileSync(process.execPath, [script, ...args], { cwd: dir, stdio: 'pipe' });
  const ui = join(dir, 'locales/fr/ui.json');
  const story = join(dir, 'locales/fr/stories/iron-man.json');
  try {
    cpSync('locales/en/ui.json', join(dir, 'locales/en/ui.json'));
    const original = 'locales/en/stories/iron-man.json';
    cpSync(original, join(dir, original));
    assert.throws(() => run('../fr'));
    assert.throws(() => run('fr', 'missing'));
    assert.ok(!existsSync(ui));
    run('fr');
    assert.ok(!existsSync(story));
    assert.match(readFileSync(ui, 'utf8'), /français/i);
    writeFileSync(ui, 'edited UI');
    run('fr', 'iron-man');
    assert.equal(readFileSync(story, 'utf8'), readFileSync(original, 'utf8'));
    writeFileSync(story, 'edited story');
    run('fr', 'iron-man');
    assert.equal(readFileSync(ui, 'utf8'), 'edited UI');
    assert.equal(readFileSync(story, 'utf8'), 'edited story');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
