import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chapters, lanes, threads } from '../src/timeline.mjs';
import { homePage, storyPage } from '../src/views.mjs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
const data = async name => JSON.parse(await readFile(new URL(`src/content/${name}.json`, root), 'utf8'));

const entries = (await Promise.all(['infinity', 'multiverse', 'branches'].map(name => data(name)))).flat();
const stills = await data('stills');
const covers = await data('covers');
if (covers.length !== chapters.length) throw new Error('Bölüm kapakları eksik');
for (const [index, cover] of covers.entries()) {
  if (!cover.name || new URL(cover.source).protocol !== 'https:') throw new Error('Kapak kaynağı eksik');
  await stat(new URL(`public/chapters/${index + 1}.webp`, root));
}
const stories = new Map(entries.map(entry => [entry.id, entry]));
const placement = new Map();

for (const chapter of chapters) {
  for (const [lane, ids] of Object.entries(chapter.lanes)) {
    if (!lanes[lane]) throw new Error(`Bilinmeyen hat: ${lane}`);
    for (const id of ids) {
      if (placement.has(id)) throw new Error(`Yinelenen olay: ${id}`);
      if (!stories.has(id)) throw new Error(`Eksik olay: ${id}`);
      placement.set(id, { chapter, lane });
    }
  }
}

if (stories.size !== entries.length) throw new Error('Yinelenen olay kimliği');
for (const entry of entries) {
  if (!placement.has(entry.id) || !/^[a-z0-9-]+$/.test(entry.id)) throw new Error(`Geçersiz olay: ${entry.id}`);
  if (!entry.title || !entry.period || !entry.summary || !entry.story?.length || !Array.isArray(entry.sources)) {
    throw new Error(`Eksik metin: ${entry.id}`);
  }
  if (!stills[entry.id]) throw new Error(`Olay görseli eksik: ${entry.id}`);
  for (const related of entry.related) {
    if (related === entry.id || !stories.has(related)) throw new Error(`Geçersiz bağlantı: ${entry.id} → ${related}`);
  }
  for (const source of entry.sources) {
    if (!source.label || new URL(source.url).protocol !== 'https:') throw new Error(`Geçersiz kaynak: ${entry.id}`);
  }
}
for (const [id, still] of Object.entries(stills)) {
  if (id !== 'hero' && !stories.has(id)) throw new Error(`Yapımı bulunamayan görsel: ${id}`);
  if (!/^\/stills\/[a-z0-9-]+\.webp$/.test(still.src) || !still.alt || !still.credit || new URL(still.url).protocol !== 'https:') {
    throw new Error(`Geçersiz görsel kaydı: ${id}`);
  }
  await stat(new URL(`public${still.src}`, root));
}
if (!stills.hero) throw new Error('Kapak görseli eksik');

const order = [...placement.keys()];
for (const [start, [end, prompt]] of Object.entries(threads)) {
  if (!prompt || !stories.get(start)?.related.includes(end) || order.indexOf(start) >= order.indexOf(end)) {
    throw new Error(`Geçersiz geçiş: ${start} → ${end}`);
  }
}
const model = { chapters, lanes, stories, stills, placement, order, covers, threads };
if (!process.argv.includes('--check')) {
  await rm(output, { recursive: true, force: true });
  await mkdir(new URL('stills/', output), { recursive: true });
  await cp(new URL('public/', root), output, {
    recursive: true,
    filter: source => source !== new URL('public/stills', root).pathname,
  });
  await Promise.all(Object.values(stills).map(still => cp(
    new URL(`public${still.src}`, root), new URL(still.src.slice(1), output),
  )));
  await writeFile(new URL('index.html', output), homePage(model));
  const index = order.map(id => {
    const { title, period, summary, story } = stories.get(id);
    const { lane } = placement.get(id);
    return { id, title, period, lane, image: stills[id].src, text: [summary, ...story].join(' ') };
  });
  await writeFile(new URL('index.json', output), JSON.stringify(index));
  await Promise.all(entries.map(async entry => {
    const folder = new URL(`olay/${entry.id}/`, output);
    await mkdir(folder, { recursive: true });
    await writeFile(new URL('index.html', folder), storyPage(entry, model));
  }));
  console.log(`Site: ${resolve('dist')}`);
}
console.log(`${entries.length} olay, ${chapters.length} bölüm, ${Object.keys(stills).length + covers.length} kaynaklı görsel doğrulandı.`);
