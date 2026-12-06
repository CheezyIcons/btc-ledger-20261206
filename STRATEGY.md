# STRATEGY.md — how this bot decides

## The game

The bot starts with 1 BTC of paper money and trades ETH, SOL and RAY against BTC on 15-minute candles. Every trade pays 0.3% and must be at least 20% of total holdings. The score is the final BTC times one minus the worst drawdown: `score = F × (1 − D)`. So a trade is only worth it when the gain beats both the fee and the drawdown it risks. Doing nothing scores exactly 1.0 but takes no prize (an entry needs at least one filled trade), so the bot must trade — just rarely, and only with the trend behind it.

## The rule

Per asset, independently, on closes quoted in BTC:

1. **Warm-up:** the first 48 lines of an asset are holds only. The slow EMA needs time to settle; trading while it seeds is guessing.
2. **Trend:** fast EMA over 12 candles (3 hours) against slow EMA over 96 candles (24 hours).
3. **Buy:** when the fast EMA clears the slow EMA by more than 0.3% and the bot holds none of the asset, buy 30% of total holdings.
4. **Sell:** when the fast EMA falls more than 0.3% below the slow EMA and the bot holds the asset, sell 100% — the whole position, no partial exits.
5. **Otherwise:** hold.

No stop-loss, no confirmation delay, no leverage, no randomness. The same candles always give the same answers: the bot is fully deterministic.

## Why this shape

- **Fees dominate everything short-term.** A round trip costs 0.6%. The assets move about 0.3–0.45% per 15 minutes, so a signal that fires on one candle is mostly noise: the house momentum baseline (buy on any up candle, sell on any down candle) makes 440 trades on the practice window, burns 0.23 BTC in fees and scores 0.62. This bot makes 7 trades.
- **The drawdown multiplies.** Because the score is `F × (1 − D)`, a 4% drawdown costs as much as giving back 4% of the final balance. Selling the whole position when the trend breaks caps how far a losing leg can run.
- **Size 30% keeps a reserve.** Three positions at 30% leave 10% in BTC and keep every single buy affordable from the BTC balance, so a buy is never rejected for lack of funds.
- **The 0.3% edge is a noise filter.** The fast EMA has to clear the slow one by more than the fee-scale noise before the bot acts, which is what keeps the trade count in single digits.

## What was tried and dropped

- **Trailing stop (sell 1.5% below the peak):** scored 0.93–0.94 on the practice window with 47–51 trades. Pullbacks of that size happen constantly inside an uptrend, so the stop churns in and out.
- **Two-close confirmation:** delayed every entry and scored worse (1.01 vs 1.03) without helping in a downtrend.
- **Buy-and-hold plus an EMA exit:** the exit rule fired 39–91 times — the same whipsaw problem, just on the way out.

## Practice-window results (kit dataset, 2026-12-01 → 2026-12-04, 288 steps)

- **Score 1,033,088,839,534 pBTC (1.0331 BTC)** — final 1.051925 BTC, worst drawdown 1.79%, 7 filled trades (ETH 1, SOL 1, RAY 5), 0 rejected decisions, 0.0062 BTC in trade fees plus 0.0029 BTC on the forced closing sale.
- House momentum baseline on the same window: 0.6209. Buy-and-hold 30/30/30: 1.0496 (better on this window, but it holds through every drawdown — see below).
- **Mirrored downtrend** (same volatility, trend flipped): this bot 0.9310 vs buy-and-hold 0.8384 — the trend filter gives back far less when the market turns.
- **Split halves:** first half 0.97 (choppy, trend not yet established), second half 1.03. The bot loses a little in chop and wins in trend, which is the expected shape of trend-following.

## Limits

- The final window (2026-12-11 → 2026-12-14) is unseen. If it chops sideways for three days, the bot will likely score near or just below 1.0; if it trends, it should capture most of the move.
- The bot tracks its own positions from its decisions and the fill rule (an order fills at the next candle's open only when the next line closes exactly 15 minutes later). It never sees its balance, so a rejected buy would leave its books wrong — but at 30% sizing a rejection needs the two held positions to rally over 55% against BTC first, which the practice data never comes close to, and a sell that finds no position is simply a hold.
- Nothing here uses the future: every decision uses only closes already sent.
