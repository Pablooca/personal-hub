import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { MetaFile } from './meta.ts'
import { dashboard, type LogEntry } from './quickLog.ts'
import { labsIdOf, rivalOf, type RivalRow } from './rivalId.ts'
import { ladderShares, trainStats } from './training.ts'

const meta = {
  decks: [
    { id: 'alakazam-dudunsparce', name: 'Alakazam Dudunsparce', icons: ['alakazam', 'dudunsparce'], ev: {} },
    { id: 'other', name: 'Other', icons: ['substitute'], ev: {} },
  ],
} as unknown as MetaFile
const app = new Map([
  ['app-alakazam', { id: 'app-alakazam', name: 'Alakazam Dudunsparce', icons: ['alakazam'] }],
  ['gone', { id: 'gone', name: 'Old Deck', icons: ['pikachu'] }],
])
const R = (opponent_archetype: string, opponent_deck_name = '', opponent_icons: string[] = []): RivalRow => ({ opponent_archetype, opponent_deck_name, opponent_icons })
const id = (r: RivalRow) => rivalOf(meta, r, app).rival

test('rivals typed by hand never collapse into the «Other» of Labs', () => {
  const rows = [R('other', 'Mi mazo raro'), R('other', 'Mazo de Juan'), R('other', 'Alakazam Slowking'), R('other', 'alakazam  slowking '), R('other', 'Alakazam Dudunsparce')]
  assert.deepEqual(rows.map(id), ['custom:mi mazo raro', 'custom:mazo de juan', 'custom:alakazam slowking', 'custom:alakazam slowking', 'alakazam-dudunsparce'])
  assert.deepEqual(rows.slice(0, 4).map((r) => labsIdOf(meta, r, app)), [null, null, null, null])
  // The dashboard and the training statistics keep them apart, each with its name.
  const entries = rows.map((r) => ({ result: 'win', format: 'bo1', first: null, reasons: [], ...rivalOf(meta, r, app) }) as unknown as LogEntry)
  assert.deepEqual(dashboard(entries).matchups.map((m) => [m.name, m.rec.w]), [['Alakazam Slowking', 2], ['Alakazam Dudunsparce', 1], ['Mazo de Juan', 1], ['Mi mazo raro', 1]])
  const s = trainStats(rows.map((r) => ({ result: 'win', format: 'bo1', wentFirst: null, cause: '', rival: id(r), date: '2026-12-20' })))
  assert.equal(s.byRival.size, 4)
  assert.equal(s.byRival.get('other'), undefined)
  assert.equal(ladderShares(s).get('custom:alakazam slowking'), 40)
})

test('known decks, the catch-all tile and decks without a name', () => {
  assert.equal(id(R('alakazam-dudunsparce')), 'alakazam-dudunsparce')
  assert.equal(id(R('app-alakazam')), 'alakazam-dudunsparce')
  assert.equal(id(R('gone')), 'app:gone')
  assert.equal(id(R('other', 'Otros', ['substitute'])), 'other')
  assert.equal(id(R('other', 'Other', ['substitute'])), 'other')
  assert.notEqual(id(R('other', '', ['a', 'b'])), id(R('other', '', ['c'])))
  assert.equal(id(R('other', '', ['b', 'a'])), id(R('other', '', ['a', 'b'])))
  assert.equal(id(R('other')), '')
  assert.equal(id(R('')), '')
})
