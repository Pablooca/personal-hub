import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bracketChances, chances, placeSteps, currentOwp, estimatedRival, projectedOwp, projectedWinPct, rivalWp, recordsBefore, rivalWinPct, simulateField, tableFit, winPct, winsNeeded, type MyRound } from './standings.ts'
import { applyDrops, dropWeight, mulberry32, myChance, myFinalPoints, myGates, observedDropRate, simulateSwiss, type SimConfig } from './simulate.ts'
import { chancePath, turningPoints } from './runSummary.ts'
import type { RivalRecord } from '../types.ts'

const rec = (w: number, l: number, t = 0, o: Partial<RivalRecord> = {}): RivalRecord => ({ w, l, t, dropped: false, bye: false, ...o })
const cfg: SimConfig = { players: 64, rounds: 6, tieRate: 0, drops: [], dropRate: 0, phase: null, topCut: 8, topCutType: 'standard', cap: 16, seed: 7 }
const KS = [8, 4, 2]
const opts = { winRate: 0.5, ks: KS, topCutType: 'standard' as const }
const near = (a: number, b: number, e = 0.03) => assert.ok(Math.abs(a - b) <= e, `${a} ≉ ${b}`)
const won = (n: number, rival: RivalRecord | null = null): MyRound[] => Array.from({ length: n }, () => ({ result: 'win', rival }))

test('win percentage follows the handbook examples', () => {
  assert.deepEqual([winPct(1, 5), winPct(3, 5), winPct(5, 5)], [0.25, 0.6, 1])
  assert.deepEqual([winPct(1, 5, true), winPct(3, 5, true), winPct(5, 5, true)], [0.25, 0.6, 0.75])
  // A bye is neither a win nor a round.
  assert.equal(rivalWinPct(rec(3, 2, 0, { bye: true })), 0.5)
  assert.equal(rivalWinPct(rec(2, 2, 1)), 0.4)
})

test('Op Win %: byes of mine are skipped, missing records are estimated from the Swiss pairing', () => {
  assert.equal(currentOwp([{ result: 'win', rival: rec(1, 1) }, { result: 'bye', rival: null }]), 0.5)
  // The rival of a no-show is an opponent like any other, with a loss.
  assert.equal(currentOwp([{ result: 'win', rival: rec(1, 1) }, { result: 'no_show', rival: rec(1, 3) }]), 0.375)
  assert.deepEqual(recordsBefore([{ result: 'no_show', rival: null }, { result: 'tie', rival: null }])[1], { w: 1, l: 0, t: 0 })
  assert.deepEqual([...bracketChances(8, ['no_show'], 0.5, [4])], [[4, 1]])
  assert.deepEqual(recordsBefore([{ result: 'win', rival: null }, { result: 'bye', rival: null }, { result: 'loss', rival: null }]), [{ w: 0, l: 0, t: 0 }, { w: 1, l: 0, t: 0 }, { w: 2, l: 0, t: 0 }])
  assert.deepEqual(estimatedRival({ w: 2, l: 0, t: 0 }, 'loss'), rec(3, 0))
  assert.equal(currentOwp([]), null)
})

test('projected Op Win %: records not up to date go on at 50 %, and stop at a phase cut', () => {
  const gates = [{ round: 8, rule: { points: 16, top: 8, max: null } }]
  // Noted 1-0 after round 1, I have played 3: 2-1 expected → 2 / 3.
  near(projectedWinPct(rec(1, 0), 3), 2 / 3, 1e-9)
  // 4-4 after the phase cut: out, nothing to add. 2-2 after round 4, I am at 11: 4-4 at the cut, out.
  assert.equal(projectedWinPct(rec(4, 4), 11, gates), 0.5)
  near(projectedWinPct(rec(2, 2), 11, gates), 0.5, 1e-9)
  // Not noted: right after our match (my 1-0 → their 0-1), then 50 % up to round 3: 1-2.
  const p = projectedOwp([{ result: 'win', rival: null }, { result: 'win', rival: rec(3, 0) }, { result: 'loss', rival: rec(3, 0) }], gates)
  assert.equal(p.estimated, 1)
  near(p.owp!, (1 / 3 + 1 + 1) / 3, 1e-9)
})

test('Limitless Op Win %: ties count half, a bye is a win, and each phase on its own', () => {
  // Checked against a two-phase online event on Limitless (all 68 + 20 players match).
  near(rivalWp({ ...rec(1, 1), t: 1 }, true), 0.5, 1e-9)
  near(rivalWp({ ...rec(0, 3), dropped: true }, true), 0.25, 1e-9)
  near(rivalWp({ ...rec(6, 0), dropped: true }, true), 1, 1e-9)
  const rule = { limitless: true, starts: [0, 8], rounds: 11 }
  const r = (result: 'win' | 'loss', w: number, l: number) => ({ result, rival: rec(w, l) }) as const
  const phase1 = Array.from({ length: 8 }, () => r('win', 4, 4))
  // In Phase 2 only its rounds count: rivals 3-0, 2-1 and 1-2 there → (1 + 2/3 + 1/3) / 3.
  const p = projectedOwp([...phase1, r('loss', 3, 0), r('win', 2, 1), r('win', 1, 2)], [], rule)
  assert.equal(p.phase, 2)
  near(p.owp!, 2 / 3, 1e-9)
  assert.equal(projectedOwp(phase1, [], rule).owp, 0.5)
  // A whole-event record (9-2) in Phase 2 is not that phase's: it is left out and estimated.
  const whole = projectedOwp([...phase1, r('loss', 9, 2), r('win', 2, 1), r('win', 1, 2)], [], rule)
  assert.equal(whole.estimated, 1)
  near(whole.owp!, (2 / 3 + 2 / 3 + 1 / 3) / 3, 1e-9) // my 0-1 → their 1-0, at 50 % for 2 more rounds: 2-1
})

test('the field agrees with the score simulator and keeps every player', () => {
  const f = simulateField(cfg, 80)
  for (const s of f) assert.equal(s.count.reduce((a, b) => a + b, 0), 64)
  assert.ok(f.every((s) => s.count[18] === 1))
  const avg = f.reduce((a, s) => a + s.count[15], 0) / f.length
  near(avg, simulateSwiss(cfg).lines.find((l) => l.points === 15)!.players, 0.01)
  assert.ok(f.every((s) => s.owp.every((l) => l.every((x) => x >= 0.25 && x <= 1))))
})

test('drops leave the field and cap their win percentage', () => {
  for (const s of simulateField({ ...cfg, drops: [0, 6, 8] }, 30)) assert.equal(s.count.reduce((a, b) => a + b, 0), 50)
})

test('certain and impossible cases', () => {
  const f = simulateField(cfg, 120)
  const first = chances(cfg, f, won(6), opts)
  assert.equal(first.cut, 1)
  assert.deepEqual([...first.swiss.values()], [1, 1, 1])
  near(first.final.get(8)!, 1)
  near(first.final.get(4)!, 0.5, 0.001)
  near(first.final.get(2)!, 0.25, 0.001)
  const last = chances(cfg, f, Array.from({ length: 4 }, () => ({ result: 'loss' as const, rival: null })), opts)
  assert.equal(last.cut, 0)
})

test('at 4-2 (one seat for fifteen) strong opponents make the difference', () => {
  const f = simulateField(cfg, 300)
  const history = (rival: RivalRecord): MyRound[] => (['win', 'win', 'win', 'win', 'loss', 'loss'] as const).map((result) => ({ result, rival }))
  const good = chances(cfg, f, history(rec(5, 1)), opts).cut!
  const bad = chances(cfg, f, history(rec(1, 5)), opts).cut!
  assert.ok(good > 0.75, String(good))
  assert.ok(bad < 0.01, String(bad))
})

test('noting better opponents never lowers the chances, and later rounds matter', () => {
  const f = simulateField(cfg, 200)
  const base: MyRound[] = [...won(3, rec(1, 2)), { result: 'loss', rival: rec(3, 1) }]
  const up: MyRound[] = [...won(3, rec(3, 1)), { result: 'loss', rival: rec(4, 0) }]
  assert.ok(chances(cfg, f, up, opts).cut! >= chances(cfg, f, base, opts).cut!)
  const c = chances(cfg, f, base, opts)
  assert.ok(c.final.get(8)! >= c.final.get(4)! && c.final.get(4)! >= c.final.get(2)!)
  assert.ok(c.rank![0] <= c.rank![1] && c.rank![1] <= c.rank![2])
})

test('without top cut the final result is the Swiss standing', () => {
  const c = { ...cfg, topCut: 0 }
  const r = chances(c, simulateField(c, 60), won(5), opts)
  assert.equal(r.cut, null)
  assert.deepEqual([...r.final], [...r.swiss])
})

test('a smaller cut than K falls back to the Swiss standing for those left out', () => {
  const c = { ...cfg, topCut: 4 }
  const r = chances(c, simulateField(c, 100), won(5), opts)
  near(r.final.get(8)!, r.swiss.get(8)!, 1e-9)
  near(r.final.get(4)!, r.cut!, 1e-9)
})

test('asymmetrical cut: everyone tied with 8th gets in, byes save a match', () => {
  const c: SimConfig = { ...cfg, topCutType: 'asymmetric' }
  const f = simulateField(c, 200)
  const lost: MyRound[] = [{ result: 'loss', rival: null }, { result: 'loss', rival: null }]
  // 22 players with 4-2 or better, at most 16 seats: 9 of the 15 tied ones.
  // Losing late means tougher opponents, so a better tiebreaker than losing early.
  const late = chances(c, f, [...won(4), ...lost], { ...opts, topCutType: 'asymmetric' }).cut!
  const early = chances(c, f, [...lost, ...won(4)], { ...opts, topCutType: 'asymmetric' }).cut!
  assert.ok(late > 0.9 && early < 0.5, `${late} ${early}`)
  assert.equal(winsNeeded(8, 1, 4), 1)
  assert.equal(winsNeeded(12, 1, 8), 0)
  assert.equal(winsNeeded(12, 9, 8), 1)
  assert.equal(winsNeeded(12, 1, 2), 2)
  assert.equal(winsNeeded(4, 6, 8), 0)
})

test('two-phase events: missing the threshold means out', () => {
  const c: SimConfig = { ...cfg, players: 1500, rounds: 13, phase: { rounds: 8, threshold: 16 }, topCutType: 'asymmetric' }
  const f = simulateField(c, 10)
  const out = chances(c, f, Array.from({ length: 4 }, () => ({ result: 'loss' as const, rival: null })), { ...opts, topCutType: 'asymmetric', draws: 200 })
  assert.equal(out.cut, 0)
  assert.equal(out.rank![1], Number.POSITIVE_INFINITY)
})

// 8 rounds → 16+ points or top 8 → 3 rounds → 24+ points, max 8.
const twoPhase = (players: number, top: number | null = null): SimConfig => ({
  ...cfg, players, rounds: 11, gates: [{ round: 8, rule: { points: 16, top: 8, max: null } }], cutRule: { points: 24, top, max: 8 },
})
const run = (c: SimConfig, text: string, winRate = 0.5) =>
  chances(c, simulateField(c, 200), [...text].map((x) => ({ result: x === 'W' ? 'win' : x === 'L' ? 'loss' : 'tie', rival: null }) as MyRound), { ...opts, winRate, draws: 8000 })

test('phases: first the chance of getting through, then the cut', () => {
  const c = twoPhase(128)
  // With a coin flip, 6 wins or more out of 8 is 37/256 = 14.5 %; nobody else fits in (≈ 18 players have 16+).
  const start = run(c, '')
  near(start.gates[0].pass, 37 / 256, 0.015)
  assert.ok(start.cut! < start.gates[0].pass)
  // 6-2: in for sure. It takes 2 wins of 3 to have 24 points.
  const at18 = run(c, 'WWWWWWLL')
  assert.equal(at18.gates[0].pass, 1)
  assert.ok(at18.cut! <= 0.52, String(at18.cut))
  // An ID is what 5-2 needs: 16 points.
  assert.equal(run(c, 'WWWWWLLT').gates[0].pass, 1)
  assert.equal(run(c, 'WWWWLLLL').gates[0].pass, 0)
  // Having played round 9 proves I went through, whatever my points.
  assert.equal(run(c, 'WWWWWLLLW').gates[0].pass, 1)
  // Three losses in phase two: 18 points are never 24.
  assert.equal(run(c, 'WWWWWWLLLLL').cut, 0)
})

test('phases: "or top 8" opens the door in a small field', () => {
  const c = twoPhase(40) // ≈ 6 players with 16+ points: some with 15 get in.
  // Losing late means tougher opponents, so a better tiebreaker than losing early.
  const [late, early] = [run(c, 'WWWWWLLL'), run(c, 'LLLWWWWW')].map((r) => r.gates[0].pass)
  assert.ok(late > 0.6 && early < 0.3, `${late} ${early}`)
  for (const s of simulateField(c, 50)) assert.ok(s.pre[8].reduce((a, b) => a + b, 0) >= 8)
  // And in the last phase it decides whether 21 points can be enough.
  assert.equal(run(c, 'WWWWWWLLWLL').cut, 0)
  assert.ok(run(twoPhase(40, 8), 'WWWWWWLLWLL').cut! > 0)
})

test('phases: the quick simulator agrees with the player by player one', () => {
  for (const c of [twoPhase(128), twoPhase(40, 8)]) {
    const sim = simulateSwiss({ ...c, sims: 2000 })
    // From zero: later on the quick one knows nothing about my tiebreaker.
    const me = { wins: 0, losses: 0, ties: 0 }
    const slow = run(c, '')
    near(myGates(me, 0.5, 0, sim.gates)[0], slow.gates[0].pass, 0.02)
    near(myChance(myFinalPoints(me, 11, 0.5, 0, sim.gates), sim), slow.cut!, 0.02)
    assert.ok(sim.seats <= 8 + 1e-9)
  }
})

test('phases: the real number of players that went on sets the field', () => {
  const known = (n: number, players = 128): SimConfig => {
    const c = twoPhase(players)
    return { ...c, gates: [{ ...c.gates![0], known: n }] }
  }
  for (const n of [12, 30]) {
    for (const s of simulateField(known(n), 40)) {
      assert.equal(s.pre[8].reduce((a, b) => a + b, 0), n)
      // More than the top 8: everyone there had 16 points or more.
      assert.equal(s.pre[8].slice(0, 16).reduce((a, b) => a + b, 0), 0)
    }
    near(simulateSwiss(known(n)).active, n, 1e-9)
  }
  // Fewer rivals for the same 8 places.
  assert.ok(run(known(12), 'WWWWWWLL').cut! > run(known(30), 'WWWWWWLL').cut!)
  // 15 points are not enough when more than 8 went on; with exactly 8 they may be.
  assert.equal(run(known(12, 40), 'WWWWWLLL').gates[0].pass, 0)
  assert.ok(run(known(8, 40), 'WWWWWLLL').gates[0].pass > 0)
  assert.equal(run(known(12), 'WWWWWLLT').gates[0].pass, 1)
})

test('phases: an opponent out at the cut is not simulated through phase two', () => {
  const c = twoPhase(128)
  const f = simulateField(c, 100)
  // I am 8-3; my round 1 opponent was 4-4 and did not go on: 50 %, not 3 more simulated rounds.
  const mine: MyRound[] = [...'WWWWWWLLWLW'].map((x, i) => ({ result: x === 'W' ? 'win' : 'loss', rival: i === 0 ? rec(4, 4) : rec(7, 4) }))
  const owp = chances(c, f, mine, opts).owp!
  near(owp, (0.5 + 10 * (7 / 11)) / 11, 1e-9)
})

test('chance path: it follows the results and finds the rounds that decided', () => {
  const c = twoPhase(128)
  const path = chancePath(c, simulateField(c, 150), [...'WWWWWWLLWLW'].map((x) => (x === 'W' ? 'win' : 'loss')), 0.5)
  assert.equal(path.length, 12)
  assert.ok(path[6] > path[0] && path[7] < path[6] && path[10] < path[9] && path[11] > path[10])
  const keys = turningPoints([0.2, 0.25, 0.6, 0.1, 0.12])
  assert.deepEqual(keys.map((k) => k.index), [2, 1])
})

test('during the top cut only the bracket counts', () => {
  assert.deepEqual([...bracketChances(8, [], 0.5, KS)], [[8, 1], [4, 0.5], [2, 0.25]])
  assert.deepEqual([...bracketChances(8, ['win'], 0.6, KS)], [[8, 1], [4, 1], [2, 0.6]])
  assert.deepEqual([...bracketChances(8, ['win', 'loss'], 0.6, KS)], [[8, 1], [4, 1], [2, 0]])
  assert.deepEqual([...bracketChances(16, ['bye'], 0.5, KS)], [[8, 1], [4, 0.5], [2, 0.25]])
})

test('fast enough for a Regional', () => {
  const t = performance.now()
  const c: SimConfig = { ...cfg, players: 2600, rounds: 14, phase: { rounds: 8, threshold: 16 } }
  chances(c, simulateField(c), won(3), opts)
  assert.ok(performance.now() - t < 4000)
})

test('late registrations join after round 1 with that round lost', () => {
  // 62 full tables + 1 bye in round 1, then 17 late players with a loss.
  const late: SimConfig = { ...cfg, players: 142, late: [17], rounds: 3, topCut: 0, drops: [4] }
  const field = simulateField(late, 40)
  for (const s of field) assert.equal(s.count.reduce((a, b) => a + b, 0), 138)
  // Nobody late can be 3-0: the unbeaten come from the 125 of round 1 (≈ 125 / 8).
  const unbeaten = field.reduce((a, s) => a + s.count[9], 0) / field.length
  assert.ok(unbeaten < 17.2, String(unbeaten))
  const swiss = simulateSwiss(late)
  near(swiss.lines.find((l) => l.points === 9)!.players, unbeaten, 0.8)
  near(swiss.active, 138, 0.01)
  // Their lost round lowers the Win % of whoever faces them: every Op Win % stays valid.
  assert.ok(field.every((s) => s.owp.every((l) => l.every((x) => x >= 0.25 && x <= 1))))
})

test('late registrations in round 2 join at 0-2', () => {
  // 100 from the start, 10 at 0-1, 6 at 0-2; 4 rounds.
  const c: SimConfig = { ...cfg, players: 116, late: [10, 6], rounds: 4, topCut: 0, drops: [] }
  const field = simulateField(c, 40)
  for (const s of field) assert.equal(s.count.reduce((a, b) => a + b, 0), 116)
  // 0-2 players can reach 6 points at most; 0-1 players 9 at most: only the 100 can be 4-0 (≈ 100 / 16).
  const unbeaten = field.reduce((a, s) => a + s.count[12], 0) / field.length
  near(unbeaten, 100 / 16, 0.8)
  near(simulateSwiss(c).lines.find((l) => l.points === 12)!.players, unbeaten, 0.8)
  near(simulateSwiss(c).active, 116, 0.01)
})

test('late registrations with a bye join at 1-0', () => {
  // 100 from the start, 16 late who got a bye in round 1; 3 rounds: 3-0 ≈ 100 / 8 + 16 / 4.
  const c: SimConfig = { ...cfg, players: 116, late: [], lateBye: [16], rounds: 3, topCut: 0, drops: [] }
  const field = simulateField(c, 60)
  for (const s of field) assert.equal(s.count.reduce((a, b) => a + b, 0), 116)
  const unbeaten = field.reduce((a, s) => a + s.count[9], 0) / field.length
  near(unbeaten, 16.5, 1.2)
  near(simulateSwiss(c).lines.find((l) => l.points === 9)!.players, 16.5, 1.2)
  assert.ok(field.every((s) => s.owp.every((l) => l.every((x) => x >= 0.25 && x <= 1))))
  // With a loss instead, only the 100 can be unbeaten.
  near(simulateSwiss({ ...c, late: [16], lateBye: [] }).lines.find((l) => l.points === 9)!.players, 12.5, 1)
  // Both in the same event: 2 with a bye and 1 with a loss, everyone counted.
  const mixed: SimConfig = { ...c, players: 103, late: [1], lateBye: [2] }
  for (const s of simulateField(mixed, 20)) assert.equal(s.count.reduce((a, b) => a + b, 0), 103)
  near(simulateSwiss(mixed).active, 103, 0.01)
})

test('table number: the fields that fit my table are the ones used', () => {
  const c: SimConfig = { ...cfg, players: 256, rounds: 8, tieRate: 0.05, dropRate: 0.08, topCut: 32, seed: 11 }
  const f = simulateField(c, 300)
  const points = [0, 3, 6, 9, 12, 12, 12]
  /** Expected players with 12 points or more when round 7 was paired. */
  const atOrAbove = (w: Float64Array) => f.reduce((a, s, i) => a + w[i] * s.pre[6].slice(12).reduce((x, y) => x + y, 0), 0)
  const fit = (table: number) => tableFit(f, [null, null, null, null, null, null, table], points)
  const plain = atOrAbove(tableFit(f, [], points).weights)
  const low = fit(Math.round(plain / 2) + 9)
  const high = fit(Math.round(plain / 2) - 22)
  near(low.weights.reduce((a, b) => a + b, 0), 1, 1e-9)
  assert.deepEqual(low.used, [7])
  assert.ok(low.ess > 5 && high.ess > 5)
  // A table further down means more players with my points or more.
  assert.ok(atOrAbove(low.weights) > atOrAbove(high.weights) + 2, `${atOrAbove(low.weights)} vs ${atOrAbove(high.weights)}`)
  const mine: MyRound[] = (['win', 'win', 'win', 'win', 'loss', 'loss'] as const).map((result) => ({ result, rival: null }))
  const r = chances(c, f, mine, { ...opts, weights: low.weights })
  assert.ok(r.cut! > 0 && r.cut! < 1)
  // Without tables nothing changes; an impossible table is ignored.
  assert.deepEqual(tableFit(f, [], points).used, [])
  const off = fit(5000)
  assert.ok(off.mismatch)
  assert.deepEqual(off.used, [])
})

test('places shown follow the top cut: the cut and each round of its bracket', () => {
  assert.deepEqual(placeSteps(16), [16, 8, 4, 2])
  assert.deepEqual(placeSteps(8), [8, 4, 2])
  assert.deepEqual(placeSteps(32), [32, 16, 8, 4, 2])
  assert.deepEqual(placeSteps(4), [4, 2])
  assert.deepEqual(placeSteps(12), [12, 8, 4, 2])
  assert.deepEqual(placeSteps(0), [8, 4, 2])
  assert.deepEqual(placeSteps(null), [8, 4, 2])
})

test('drop weight: share of points lost squared, with a small residual for the undefeated', () => {
  assert.equal(dropWeight(0, 3), 1)
  near(dropWeight(6, 3), 1 / 9, 1e-9)
  near(dropWeight(12, 5), 0.04, 1e-9)
  assert.equal(dropWeight(9, 3), 0.01)
  assert.equal(dropWeight(15, 5), 0.01)
  assert.ok(dropWeight(3, 3) > dropWeight(6, 3) && dropWeight(6, 3) > dropWeight(9, 3))
})

test('count engine: drops are exact and can reach the undefeated', () => {
  // Only undefeated players left: they drop too (before, nobody did).
  const only = Float64Array.from([0, 0, 0, 0, 0, 0, 10])
  applyDrops(only, 3, 2, mulberry32(1))
  assert.equal(only[6], 7)
  // The noted number always leaves, mostly from the bottom.
  const mixed = Float64Array.from([20, 0, 0, 20, 0, 0, 20])
  applyDrops(mixed, 15, 2, mulberry32(2))
  assert.equal(mixed.reduce((a, b) => a + b, 0), 45)
  assert.ok(mixed[0] < mixed[3] && mixed[3] <= mixed[6], String([...mixed]))
})

test('field engine: noted drops leave exactly, and an undefeated player drops now and then', () => {
  // 64 players, no ties: 32 at 1-0 and 32 at 0-1 after round 1; 20 drop.
  const c: SimConfig = { ...cfg, players: 64, rounds: 3, tieRate: 0, topCut: 0, drops: [20, 10] }
  const f = simulateField(c, 300)
  for (const s of f) {
    assert.equal(s.pre[1].reduce((a, b) => a + b, 0), 44)
    assert.equal(s.pre[2].reduce((a, b) => a + b, 0), 34)
  }
  assert.ok(f.some((s) => s.pre[1][3] < 32), 'some 1-0 player dropped')
  // Most drops still come from 0-1.
  near(f.reduce((a, s) => a + s.pre[1][3], 0) / f.length, 32, 1)
  // Out of tries: 10 players, 8 drops (5 losers, then undefeated) still leave exactly 2.
  for (const s of simulateField({ ...c, players: 10, drops: [8] }, 50)) assert.equal(s.pre[1].reduce((a, b) => a + b, 0), 2)
})

test('observed drop rate: drops ÷ active players over the rounds noted', () => {
  assert.equal(observedDropRate({ players: 100 }, []), 0)
  assert.equal(observedDropRate({ players: 100 }, [null, null]), 0)
  // 100 active, 10 drop (10 %); then 90 + 0 late, 9 drop (10 %).
  near(observedDropRate({ players: 100 }, [10, 9]), 0.1, 1e-9)
  // Late registrations join the count: 90 start, 6 drop, 10 late join → 4 of 94 in round 2.
  near(observedDropRate({ players: 100, late: [10] }, [6, 4]), (6 / 90 + 4 / 94) / 2, 1e-9)
  // A phase end with 32 going on: 8 of them drop.
  near(observedDropRate({ players: 100, gates: [{ round: 1, rule: { points: 3, top: null, max: null }, known: 32 }] }, [null, 8]), 0.25, 1e-9)
})
