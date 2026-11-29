// Breakout Rider — a long-only trend-following bot for cbBTC/USDC 1-minute bars.
//
// Idea: Bitcoin's 1-minute price is mostly noise (per-minute sigma ~7 bps on the
// dev window), but real legs run for hours and travel 2-3%. This bot does nothing
// for hours at a time and then rides one confirmed leg, instead of churning on
// every wiggle and paying ~26-40 bps of fees, slippage and pool impact per round
// trip. It is deliberately boring: one rule in, two rules out.
//
//   - Entry: the close breaks above the trailing 30-bar high by at least 20 bps.
//     20 bps is about 3x the 1-minute sigma, so a flat-bar tick or a one-trade
//     blip cannot trigger it; it takes a genuine push to a new high. Full size:
//     the whole cash balance, because a confirmed breakout is the strong setup
//     and a half-size entry on a 2-3% leg leaves the money on the table.
//   - Exit (whole position), whichever comes first:
//       * trailing stop: the close falls 100 bps below the highest close seen
//         since entry — lets a real leg run, caps the give-back at ~1%;
//       * hard stop: the position is worth 100 bps less than its cost —
//         a breakout that fails outright is cut, not averaged down.
//     There is no take-profit: cutting a trend leg at an arbitrary target is
//     what turns winners into small change. The trailing stop is the exit.
//   - No re-entry rule, no cooldown: after an exit the entry rule simply
//     applies again to the next bar. A fresh confirmed breakout is a fresh setup.
//
// Everything is a ratio of prices, so the price scale never matters. The bot is
// deterministic: float64 arithmetic on the closes seen so far only, no clock,
// no randomness, no environment, no network, no files. It only ever looks at
// bars already closed (no lookahead) and only trades the one symbol in hello.

import { runBars, type BarsState, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
/** Trailing lookback for the breakout high, in bars. */
const LOOKBACK_BARS = 30;
/** Entry confirmation: close must clear the trailing high by this much (bps). */
const BREAKOUT_BPS = 20;
/** Trailing stop and hard stop, in bps below the peak close / entry cost. */
const TRAIL_BPS = 100;
const STOP_BPS = 100;
/** Max slippage vs the latest close, in bps (1%: a fill past it is refused). */
const MAX_SLIPPAGE_BPS = 100;

/** Highs of the bars seen so far, oldest first, raw price units (scale-free). */
const highs: number[] = [];
/** Highest close seen while holding the current position, or null when flat. */
let peakClose: number | null = null;

function trailingHigh(): number | null {
  if (highs.length < LOOKBACK_BARS) return null;
  let high = 0;
  for (let i = highs.length - LOOKBACK_BARS; i < highs.length; i++) {
    if (highs[i]! > high) high = highs[i]!;
  }
  return high;
}

await runBars({
  onBatch(state: BarsState, batch) {
    if (state.warmingUp) return [];
    const bar = batch.bars.find((b) => b.symbol === SYMBOL);
    if (bar === undefined) return [];
    const close = Number(bar.c);
    const held = state.positions.get(SYMBOL);

    if (held !== undefined) {
      if (peakClose === null) peakClose = close;
      if (close > peakClose) peakClose = close;
      // Trailing stop: close 100 bps below the peak close since entry.
      // close <= peak * (10000 - 100) / 10000, cross-multiplied to integers.
      const trailed = close * 10000 <= peakClose * (10000 - TRAIL_BPS);
      // Hard stop: position worth 100 bps less than its cost (fees included).
      const stopped = state.value(SYMBOL, held.qty) * 10000n <= held.cost * BigInt(10000 - STOP_BPS);
      if (trailed || stopped) {
        peakClose = null;
        const sell: SellInput = { side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS };
        return [sell];
      }
      highs.push(Number(bar.h));
      return [];
    }

    // Flat: look for a confirmed breakout above the trailing 30-bar high.
    peakClose = null;
    const high = trailingHigh();
    if (high !== null && close * 10000 > high * (10000 + BREAKOUT_BPS)) {
      const room = state.weightRoom(SYMBOL);
      let spend = state.cash < room ? state.cash : room;
      if (spend < BigInt(state.hello.fees.min_notional_quote_units)) spend = 0n;
      highs.push(Number(bar.h));
      if (spend === 0n) return [];
      // Seed the trailing-stop reference at the decision close, so a sharp
      // gap down on the fill bar itself still counts as a failed breakout
      // instead of silently re-basing the peak to the lower price.
      peakClose = close;
      const buy: BuyInput = { side: 'buy', symbol: SYMBOL, notional_quote_units: spend, max_slippage_bps: MAX_SLIPPAGE_BPS };
      return [buy];
    }
    highs.push(Number(bar.h));
    return [];
  },
});
