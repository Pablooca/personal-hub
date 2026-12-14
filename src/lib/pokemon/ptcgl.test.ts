import { test } from 'node:test'
import assert from 'node:assert/strict'
import { detectArchetype, isPtcglLog, parseLog } from './ptcgl.ts'

/** A real opening, to calibrate the parser (only used by the tests). */
const SAMPLE_LOG = `Setup
PerkaNL chose heads for the opening coin flip.
PerkaNL won the coin toss.
PerkaNL decided to go second.
PerkaNL drew 7 cards for the opening hand.
- 7 drawn cards.
Pablooca drew 7 cards for the opening hand.
- 7 drawn cards.
   • Mega Froslass ex, Duskull, Boss's Orders, Switch, Duskull, Ciphermaniac's Codebreaking, Rare Candy
PerkaNL played Honedge to the Active Spot.
PerkaNL played Honedge to the Bench.
Pablooca played Duskull to the Active Spot.
Pablooca played Duskull to the Bench.

Pablooca's Turn
Pablooca drew Ultra Ball.
Pablooca played Ultra Ball.
- Pablooca discarded 2 cards.
   • Mega Froslass ex, Boss's Orders
- Pablooca drew Mega Kangaskhan ex.
- Pablooca shuffled their deck.
Pablooca played Mega Kangaskhan ex to the Bench.
Pablooca played Switch.
- Pablooca's Mega Kangaskhan ex was switched with Pablooca's Duskull to become the Active Pokémon.
Pablooca's Mega Kangaskhan ex is now in the Active Spot.
Pablooca's Mega Kangaskhan ex used Run Errand.
- Pablooca drew 2 cards.
   • Night Stretcher, Lillie's Determination
Pablooca ended their turn.

PerkaNL's Turn
PerkaNL drew a card.
PerkaNL played Gwynn.`


test('PTCGL log: coin, turns, boards and my hand', () => {
  const g = parseLog(SAMPLE_LOG)
  assert.equal(g.player, 'Pablooca')
  assert.equal(g.opponent, 'PerkaNL')
  assert.equal(g.wentFirst, true)
  assert.equal(g.wonCoin, false)
  assert.ok(isPtcglLog(SAMPLE_LOG) && !isPtcglLog('https://replay.pokemonshowdown.com/x'))
  assert.equal(g.result, null)
  assert.deepEqual(g.turns.map((t) => t.label), ['Preparación', 'Turno 1 de Pablooca', 'Turno 1 de PerkaNL'])
  const setupEnd = g.steps[g.turns[0].last].board
  assert.equal(setupEnd.opp.active?.name, 'Honedge')
  assert.equal(setupEnd.opp.bench.length, 1)
  assert.equal(setupEnd.me.active?.name, 'Duskull')
  assert.deepEqual(setupEnd.me.hand.sort(), ["Boss's Orders", "Ciphermaniac's Codebreaking", 'Mega Froslass ex', 'Rare Candy', 'Switch'])
  const end = g.steps.at(-1)!.board
  assert.equal(end.me.active?.name, 'Mega Kangaskhan ex')
  assert.deepEqual(end.me.bench.map((m) => m.name).sort(), ['Duskull', 'Duskull'])
  assert.ok(end.me.hand.includes('Night Stretcher') && end.me.hand.includes("Lillie's Determination"))
  assert.ok(!end.me.hand.includes('Mega Froslass ex'))
  assert.ok(end.me.discard.includes('Ultra Ball') && end.me.discard.includes('Mega Froslass ex'))
  assert.ok(end.opp.discard.includes('Gwynn'))
  assert.deepEqual(g.oppPokemon, ['Honedge'])
})

test('PTCGL log: attacks, KOs, prizes, stadium and winner', () => {
  const log = `Setup
A drew 7 cards for the opening hand.
Pablooca drew 7 cards for the opening hand.
A played Dreepy to the Active Spot.
Pablooca played Mega Kangaskhan ex to the Active Spot.

A's Turn
A drew a card.
A attached Psychic Energy to Dreepy in the Active Spot.
A played Artazon to the Stadium spot.
A ended their turn.

Pablooca's Turn
Pablooca drew Basic Fighting Energy.
Pablooca attached Basic Fighting Energy to Mega Kangaskhan ex in the Active Spot.
Pablooca's Mega Kangaskhan ex used Rapid-Fire Combo on A's Dreepy for 200 damage.
A's Dreepy was Knocked Out!
Pablooca took a Prize card.
   • Iono
All of A's Pokémon are Knocked Out. Pablooca wins.`
  const g = parseLog(log)
  assert.equal(g.wentFirst, false)
  assert.equal(g.result, 'win')
  const atk = g.steps.find((s) => s.kind === 'attack')!.board
  assert.equal(atk.opp.active?.damage, 200)
  assert.deepEqual(atk.opp.active?.energy, ['Psychic Energy'])
  const end = g.steps.at(-1)!.board
  assert.equal(end.opp.active, null)
  assert.equal(end.me.prizes, 5)
  assert.equal(end.stadium, 'Artazon')
  assert.ok(end.me.hand.includes('Iono'))
  assert.deepEqual(end.me.active?.energy, ['Basic Fighting Energy'])
})

test('archetype detection by icon Pokémon', () => {
  const decks = [
    { id: 'dragapult-ex', name: 'Dragapult', icons: ['dragapult'], share: 17 },
    { id: 'dragapult-dusknoir', name: 'Dragapult Dusknoir', icons: ['dragapult', 'dusknoir'], share: 3 },
    { id: 'zoroark', name: "N's Zoroark", icons: ['zoroark'], share: 7 },
  ]
  assert.equal(detectArchetype(decks, ['Dreepy', 'Dragapult ex'])?.id, 'dragapult-ex')
  assert.equal(detectArchetype(decks, ['Dragapult ex', 'Dusknoir'])?.id, 'dragapult-dusknoir')
  assert.equal(detectArchetype(decks, ["N's Zoroark ex"])?.id, 'zoroark')
  assert.equal(detectArchetype(decks, ['Pikachu']), null)
})

test('archetype detection follows evolution lines', () => {
  const decks = [
    { id: 'doublade-por', name: 'Doublade', icons: ['doublade'], share: 1 },
    { id: 'dragapult-ex', name: 'Dragapult', icons: ['dragapult'], share: 17 },
  ]
  const prevo = { doublade: 'honedge', aegislash: 'doublade', dragapult: 'drakloak', drakloak: 'dreepy' }
  assert.equal(detectArchetype(decks, ['Honedge'], prevo)?.id, 'doublade-por')
  assert.equal(detectArchetype(decks, ['Dreepy'], prevo)?.id, 'dragapult-ex')
})

test('curly apostrophes, damage counters, Energy Switch and named Prize cards', () => {
  const log = `Setup
Ana won the coin toss.
Ana decided to go first.
Ana drew 7 cards for the opening hand.
- 7 drawn cards.
   • Riolu, Ultra Ball
Bea drew 7 cards for the opening hand.
- 7 drawn cards.
Ana played Riolu to the Active Spot.
Bea played Dreepy to the Active Spot.
Bea played Duskull to the Bench.

Ana's Turn
Ana drew Fighting Gong.
Ana attached Basic Fighting Energy to Riolu in the Active Spot.
Ana's Riolu used Jab on Bea’s Dreepy for 30 damage.

Bea's Turn
Bea drew a card.
Bea attached Basic Psychic Energy to Duskull on the Bench.
Bea played Energy Switch.
- Bea attached Basic Psychic Energy to Dreepy in the Active Spot.
Bea put 2 damage counters on Bea's Riolu.
Ana's Riolu was Knocked Out!
Bea took a Prize card.
A card was added to Bea's hand.`
  const g = parseLog(log, 'Ana')
  const at = (needle: string) => g.steps.find((s) => s.line.includes(needle))!
  assert.equal(at('used Jab').board.opp.active!.damage, 30)
  assert.deepEqual(at('used Jab').hit, [{ who: 'opp', name: 'Dreepy', amount: 30 }])
  const sw = at('Energy Switch').board.opp
  assert.equal(sw.active!.energy.length, 1)
  assert.equal(sw.bench[0].energy.length, 0)
  assert.deepEqual(at('damage counters').hit, [{ who: 'me', name: 'Riolu', amount: 20 }])
  assert.equal(g.steps.at(-1)!.board.opp.prizes, 5)
})
