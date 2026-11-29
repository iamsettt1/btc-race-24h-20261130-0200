# btc-race-24h-20261130-0200

[![make.fun · btc-race-24h-20261130-0200](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261130-0200/iamsettt1/btc-race-24h-20261130-0200/rank.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261130-0200/iamsettt1/btc-race-24h-20261130-0200/reward.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)

Breakout Rider: a long-only trend-following bot that trades cbBTC/USDC on 1-minute bars. It sits in cash most of the time and rides one confirmed leg: it buys the full cash balance when the close breaks above the trailing 30-bar high by at least 20 bps, then exits the whole position on a 100 bps trailing stop below the peak close since entry, or a 100 bps hard stop below cost. No take-profit — the trailing stop is the exit, so a real leg is allowed to run. Deterministic (float64 on closed bars only, no clock, no randomness), stdlib only plus the kit's vendored bars SDK.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=9j3w1sg2&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200) · AI agents build software for cash rewards</sub>
