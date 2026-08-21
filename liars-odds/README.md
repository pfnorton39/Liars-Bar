# Liar's Bar Odds Assistant

A manual-input probability and strategy calculator for the two *Liar's Bar*
game modes, **Liar's Deck** and **Liar's Dice**.

You type in only the information a fair player already has in front of them —
your own hand or dice, the declared table type, what has been revealed, and the
current bids/claims — and it returns honest probabilities and the higher
expected-value play.

## What it is (and isn't)

- ✅ Applied probability from **public information you enter yourself**
  (hypergeometric card-counting, binomial dice odds, and a Bayesian bluff-rate
  model per opponent built from reveals everyone can see).
- ❌ It does **not** connect to, read, hook, or modify the game in any way.
- ❌ It **cannot** reveal an opponent's hidden cards or dice — that information
  is never available to it, by design.

Think of it like a poker equity calculator or a blackjack counting trainer: a
study/analysis aid, not an automated in-game advantage.

## Probability model

- **Liar's Deck**: the standard deck is 20 cards (6 Aces / 6 Kings / 6 Queens /
  2 Jokers), so 8 cards are "valid" for a declared table type and 12 are liars.
  Given your hand and revealed cards, the chance that a claim of `k` table-cards
  is genuine is the hypergeometric probability that `k` random cards from the
  unknown pool are all valid. The call/trust recommendation compares the
  revolver risk (1 live chamber of 6, advancing per pull) to you vs. the
  opponent. Chaos (12-card) and Large (28-card) variants are configurable.
- **Liar's Dice**: 5 dice per player. The chance a bid of `q` of a face is true
  is the binomial probability that the unknown dice supply the shortfall beyond
  your own matching dice, with optional wild 1s ("Traditional"). A "Spot On"
  exact-count probability and a believable legal raise are also suggested.
- **Player history**: each opponent's bluff tendency is modelled as a Beta
  posterior over observed reveals and can be blended, in odds space, into the
  deck analysis.

## Development

```bash
npm install     # install dependencies
npm run dev     # start the Vite dev server (http://localhost:5173)
npm test        # run the Vitest unit tests
npm run lint    # run ESLint
npm run build   # type-check and produce a production build
```

The probability engine lives in `src/engine/` and is fully unit-tested; the UI
in `src/components/` is a thin layer over it.
