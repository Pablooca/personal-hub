/**
 * Consistency of a 60-card list with the hypergeometric distribution.
 *
 *  - Opening: chance of at least one Basic Pokémon in the first 7 (else mulligan), and the
 *    expected number of mulligans.
 *  - Key cards: chance of seeing at least one copy in the opening hand + the first draw of
 *    the turn (8 cards), counting only hands that are kept (mulligans redraw).
 *  - Prizes: chance that 1 copy (or every copy) of a card ends up among the 6 Prize cards.
 */
const DECK = 60
const HAND = 7
const PRIZES = 6

/** n choose k as a float (fine up to 60). */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  k = Math.min(k, n - k)
  let r = 1
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i
  return r
}

/** P(exactly k successes) drawing `draws` from `pop` with `succ` successes. */
export function hyper(pop: number, succ: number, draws: number, k: number): number {
  return (choose(succ, k) * choose(pop - succ, draws - k)) / choose(pop, draws)
}

/** P(at least one success). */
export const atLeastOne = (pop: number, succ: number, draws: number) => 1 - hyper(pop, succ, draws, 0)

/** Chance of a hand with at least one Basic (so no mulligan). */
export const basicOpening = (basics: number, deck = DECK) => atLeastOne(deck, basics, HAND)

/** Expected mulligans before a keepable hand. */
export const expectedMulligans = (basics: number, deck = DECK) => {
  const p = basicOpening(basics, deck)
  return p > 0 ? (1 - p) / p : Infinity
}

/**
 * Chance of seeing at least one of `copies` in a kept hand (one with a Basic): the opening 7,
 * plus the first draw of the turn when `draw` is set (8 cards).
 *   P(no copy in the 7 and a Basic among them) × P(8th card is no copy) / P(a Basic in the 7)
 * When the card is itself a Basic, "a Basic among them" must be another Basic.
 */
export function seenByKept(copies: number, basics: number, draw = true, cardIsBasic = false, deck = DECK): number {
  const keep = basicOpening(basics, deck)
  if (keep <= 0) return 0
  const noCopy7 = hyper(deck, copies, HAND, 0)
  const noCopyNoBasic7 = choose(deck - copies - (cardIsBasic ? basics - copies : basics), HAND) / choose(deck, HAND)
  const keptNoCopy = (noCopy7 - noCopyNoBasic7) * (draw ? (deck - HAND - copies) / (deck - HAND) : 1)
  return Math.max(0, Math.min(1, 1 - keptNoCopy / keep))
}

/** Chance that at least one copy is prized (among 6 of the 53 cards left after the opening 7). */
export const prizedAny = (copies: number, deck = DECK) => atLeastOne(deck, copies, PRIZES)
/** Chance that every copy is prized. */
export const prizedAll = (copies: number, deck = DECK) => (copies > PRIZES ? 0 : choose(deck - copies, PRIZES - copies) / choose(deck, PRIZES))
