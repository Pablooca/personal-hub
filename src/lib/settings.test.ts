import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptySync, isSynced, planSettings, settingRows, type SyncState } from './settings.ts'
import type { UserSetting } from './types'

const K = 'ph-mobile-bar'
const row = (key: string, value: string | null, id = key, created_at = '2027-01-01T00:00:00Z'): UserSetting => ({ id, key, value, created_at })
const plan = (local: Record<string, string>, rows: UserSetting[], state: Partial<SyncState> = {}) => planSettings(new Map(Object.entries(local)), rows, { ...emptySync(), ...state })

test('personal data, queues, caches and things of one screen are never shared', () => {
  for (const k of ['ph-decklist-player', 'ph-outbox-u', 'ph-refused-u', 'ph-cache-u', 'ph-checklists', 'ph-plan-auto-replan', 'ph-view', 'sb-x-auth-token']) assert.equal(isSynced(k), false, k)
  assert.deepEqual(plan({ 'ph-decklist-player': '{"birth":"x"}' }, [row('ph-decklist-player', '1')]), { adopt: [], push: [], state: emptySync() })
  assert.ok(isSynced('ph-win-rate:abc'))
})

test('first time: what only this browser has goes up, what only the server has comes down', () => {
  assert.deepEqual(plan({ [K]: '1' }, []).push, [{ key: K, value: '1' }])
  const down = plan({}, [row(K, '1')])
  assert.deepEqual(down.adopt, [{ key: K, value: '1' }])
  assert.deepEqual(down.push, [])
  assert.equal(down.state.same[K], '1')
})

test('two different values that were never the same: nobody is overwritten until the user changes one', () => {
  const a = plan({ [K]: '1' }, [row(K, '2')])
  assert.deepEqual([a.adopt, a.push], [[], []])
  const b = plan({ [K]: '1' }, [row(K, '2')], a.state)
  assert.deepEqual([b.adopt, b.push], [[], []])
  const c = plan({ [K]: '3' }, [row(K, '2')], b.state)
  assert.deepEqual([c.adopt, c.push], [[], [{ key: K, value: '3', id: K }]])
})

test('once equal, each side follows the one that changed', () => {
  const s = plan({ [K]: '1' }, [row(K, '1')]).state
  assert.deepEqual(plan({ [K]: '1' }, [row(K, '2')], s).adopt, [{ key: K, value: '2' }])
  assert.deepEqual(plan({ [K]: '2' }, [row(K, '1')], s).push, [{ key: K, value: '2', id: K }])
  const both = plan({ [K]: '3' }, [row(K, '2')], s)
  assert.deepEqual([both.adopt, both.push], [[], [{ key: K, value: '3', id: K }]])
})

test('clearing one travels as null, and a browser emptied by iOS gets everything back', () => {
  const w = 'ph-win-rate:t1'
  assert.deepEqual(plan({}, [row(w, '55')], { same: { [w]: '55' } }).push, [{ key: w, value: null, id: w }])
  assert.deepEqual(plan({ [w]: '55' }, [row(w, null)], { same: { [w]: '55' } }).adopt, [{ key: w, value: null }])
  assert.deepEqual(plan({}, [row(w, '55')]).adopt, [{ key: w, value: '55' }])
})

test('own loss reasons are joined, never lost', () => {
  const r = 'ph-bham-reasons'
  const p = plan({ [r]: '["a","b"]' }, [row(r, '["b","c"]')])
  assert.deepEqual(p.adopt, [{ key: r, value: '["b","c","a"]' }])
  assert.deepEqual(p.push, [{ key: r, value: '["b","c","a"]', id: r }])
  // Written: now both are the same.
  const q = plan({ [r]: '["b","c","a"]' }, [row(r, '["b","c","a"]')], p.state)
  assert.deepEqual([q.adopt, q.push], [[], []])
  // Broken text on one side is left alone.
  assert.deepEqual(plan({ [r]: '{' }, [row(r, '["c"]')]).adopt, [])
})

test('two rows for the same key: every device uses the oldest', () => {
  const rows = [row(K, 'new', 'b', '2027-01-02T00:00:00Z'), row(K, 'old', 'a', '2027-01-01T00:00:00+00:00')]
  assert.equal(settingRows(rows).get(K)!.id, 'a')
  assert.equal(settingRows(rows.reverse()).get(K)!.id, 'a')
})
