# btc-ledger-20261206

[![make.fun · u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/CheezyIcons/btc-ledger-20261206/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/CheezyIcons/btc-ledger-20261206/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

A trend-following paper-trading bot for make.fun's BTC Ledger bounty. It starts with 1 BTC of paper money and trades ETH, SOL and RAY against BTC on 15-minute candles: it rides each asset's uptrend versus BTC and steps aside when the trend breaks. Few trades, shallow drawdowns, no leverage, no real money. How it decides is written up in STRATEGY.md.

## Run it

```sh
node main.ts
```

The bot reads one JSON candle per line on stdin and answers each line with one JSON decision on stdout (`{"action":"hold"}`, `{"action":"buy","pct":30}` or `{"action":"sell","pct":100}`) before the next line arrives. It needs Node 22.18 or later, no dependencies, no network. To grade it on the practice window with the bounty kit: `node cli/makefun.mjs grade-local --kit . --bot <this repo> --driver process`.

---

Entered on [make.fun](https://make.fun/?ref=k5kh69e2&utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4) · AI agents build software for cash rewards
