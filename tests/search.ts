import assert from 'node:assert/strict';
import { indexSearch, rankSearch, type SearchRecord } from '../src/client/rank.js';

const fixture = (id: string, title: string, text = '', period = '', world = ''): SearchRecord => ({
  id,
  title,
  text,
  period,
  world,
  summary: '',
});

const index = indexSearch([
  fixture(
    'text',
    'Avengers: Endgame',
    'WandaVision uzun bir kışın ardından Westview’de geçer. X-Men ve Loki burada anılır.',
  ),
  fixture('loki-2', 'Loki Season 2', 'Victor Timely ile zaman yolculuğu.'),
  fixture('x-men', 'X-Men'),
  fixture('x2', 'X2: X-Men United', '', '', 'X-Men'),
  fixture('wandavision', 'WandaVision', ''),
  fixture('loki-1', 'Loki', ''),
  fixture('first-steps', 'The Fantastic Four: First Steps', '', 'Ayrı bir gerçeklik', 'Earth-828'),
  fixture('tva', 'TVA', 'Işık ağaçtan geçer.'),
  fixture('avengers', 'The Avengers', 'S.H.I.E.L.D.'),
  fixture('thor', 'Thor', 'Ordinary men witness what happened in New Mexico.'),
]);
const ids = (query: string) => rankSearch(index, query).map((hit) => hit.id);

assert.deepEqual(ids('Avengers'), ['avengers', 'text']);
assert.deepEqual(ids('shield'), ['avengers']);
assert.deepEqual(ids('Loki'), ['loki-1', 'loki-2', 'text']);
assert.deepEqual(ids('WandaVsion'), ['wandavision', 'text']);
assert.deepEqual(ids('xmen'), ['x-men', 'x2', 'text']);
assert.deepEqual(ids('X MEN').slice(0, 2), ['x-men', 'x2']);
assert.deepEqual(ids('X—Men').slice(0, 2), ['x-men', 'x2']);
assert.deepEqual(ids('First Steps'), ['first-steps']);
assert.deepEqual(ids('ISIK'), ['tva']);
assert.deepEqual(ids('gerceklik'), ['first-steps']);
assert.deepEqual(ids('Vicotr Timely'), ['loki-2']);
assert.deepEqual(ids('Earth 828'), ['first-steps']);
assert.deepEqual(ids('something unrelated'), []);
assert.deepEqual(ids(' … '), []);

const japanese = indexSearch([fixture('loki', 'ロキ', 'ロキが多元宇宙を救う。')]);
assert.equal(rankSearch(japanese, '多元宇宙')[0]?.id, 'loki');

const withScenes = indexSearch([
  {
    ...fixture('endgame', 'Avengers: Endgame', 'Steve returned the stones'),
    connections: { 'first-avenger': 'Steve and Peggy dance', 'iron-man': 'the engraved reactor' },
  },
]);
assert.equal(rankSearch(withScenes, 'Endgame')[0]?.connection, undefined);
assert.equal(rankSearch(withScenes, 'Steve')[0]?.connection, undefined);
assert.equal(rankSearch(withScenes, 'Endgame engraved')[0]?.connection, 'iron-man');
assert.equal(rankSearch(withScenes, 'Peggy')[0]?.connection, 'first-avenger');
assert.deepEqual(rankSearch(withScenes, 'Peggy engraved'), []);
