// btc-ledger: a trend bot that trades ETH, SOL and RAY against BTC.
// One decision per candle line, answered before the next line arrives.
// Idea: each asset's price is quoted in BTC, so a rising ratio means the asset
// beats BTC. The bot rides a ratio uptrend (fast EMA above slow EMA by a margin)
// and steps aside when the uptrend breaks (fast EMA below slow EMA by a margin).
// It trades rarely: a 0.3% fee each way punishes every extra round trip, so the
// margin, the long slow window and the warm-up all exist to keep it out of chop.

const STEP_MS = 900_000; // one candle
const FAST_N = 12; // fast EMA: 12 candles = 3 hours
const SLOW_N = 96; // slow EMA: 96 candles = 24 hours
const KF = 2 / (FAST_N + 1);
const KS = 2 / (SLOW_N + 1);
const EDGE = 0.003; // fast must clear slow by 0.3% to act
const BUY_PCT = 30; // each buy spends 30% of total holdings
const SELL_PCT = 100; // each sell closes the whole position
const WARMUP = 48; // lines per asset before the first trade (EMAs seeding)
const HOLD = '{"action":"hold"}\n';

/** What the bot remembers about one asset. */
interface CoinState {
  seen: number; // lines answered for this asset
  fast: number; // fast EMA of closes, in pBTC
  slow: number; // slow EMA of closes, in pBTC
  holding: boolean; // a position it believes it holds
  awaiting: { kind: 'buy' | 'sell'; t: number } | null; // order from its last line
}

const coins = new Map<string, CoinState>();

/** Pulls stdin apart into lines, one at a time, waiting for each. */
class LineFeed {
  private tail = Buffer.alloc(0);
  private queue: string[] = [];
  private waiter: ((v: string | null) => void) | null = null;
  private ended = false;

  constructor() {
    process.stdin.on('data', (chunk: Buffer) => {
      this.tail = this.tail.length === 0 ? chunk : Buffer.concat([this.tail, chunk]);
      for (let at = this.tail.indexOf(0x0a); at !== -1; at = this.tail.indexOf(0x0a)) {
        this.push(this.tail.subarray(0, at).toString('utf8'));
        this.tail = this.tail.subarray(at + 1);
      }
    });
    process.stdin.on('end', () => {
      if (this.tail.length > 0) this.push(this.tail.toString('utf8'));
      this.ended = true;
      if (this.waiter !== null) {
        const w = this.waiter;
        this.waiter = null;
        w(null);
      }
    });
  }

  private push(line: string): void {
    if (this.waiter !== null) {
      const w = this.waiter;
      this.waiter = null;
      w(line);
    } else {
      this.queue.push(line);
    }
  }

  next(): Promise<string | null> {
    const queued = this.queue.shift();
    if (queued !== undefined) return Promise.resolve(queued);
    if (this.ended) return Promise.resolve(null);
    return new Promise((resolve) => {
      this.waiter = resolve;
    });
  }
}

/** The decision for one candle line. Anything unreadable is a hold. */
function decide(line: string): string {
  let msg: { asset?: unknown; t?: unknown; open?: unknown; close?: unknown };
  try {
    msg = JSON.parse(line);
  } catch {
    return HOLD;
  }
  if (msg === null || typeof msg !== 'object') return HOLD;
  const { asset, t, open, close } = msg;
  if (typeof asset !== 'string' || !Number.isSafeInteger(t) || typeof open !== 'string' || typeof close !== 'string') return HOLD;
  if (!/^[0-9]{1,20}$/.test(open) || !/^[0-9]{1,20}$/.test(close)) return HOLD;
  const price = Number(BigInt(close));
  if (!(price > 0)) return HOLD;

  let st = coins.get(asset);
  if (st === undefined) {
    st = { seen: 0, fast: price, slow: price, holding: false, awaiting: null };
    coins.set(asset, st);
  }
  // The order from this asset's previous line filled at this candle's open only
  // when this is the very next step; a later line means the asset had no candle
  // at the next step, so the order was rejected (no_candle) and nothing changed.
  if (st.awaiting !== null && (t as number) === st.awaiting.t + STEP_MS) {
    st.holding = st.awaiting.kind === 'buy';
  }
  st.awaiting = null;
  st.seen += 1;

  // EMAs keep seeding through the warm-up, so they are settled when trading starts.
  st.fast = price * KF + st.fast * (1 - KF);
  st.slow = price * KS + st.slow * (1 - KS);

  if (st.seen <= WARMUP) return HOLD;
  const up = st.fast > st.slow * (1 + EDGE);
  const down = st.fast < st.slow * (1 - EDGE);
  if (!st.holding && up) {
    st.awaiting = { kind: 'buy', t: t as number };
    return `{"action":"buy","pct":${BUY_PCT}}\n`;
  }
  if (st.holding && down) {
    st.awaiting = { kind: 'sell', t: t as number };
    return `{"action":"sell","pct":${SELL_PCT}}\n`;
  }
  return HOLD;
}

/** Write one line, waiting for the pipe when it is full. */
function emit(text: string): Promise<void> {
  if (process.stdout.write(text)) return Promise.resolve();
  return new Promise((resolve) => process.stdout.once('drain', resolve));
}

async function run(): Promise<void> {
  const feed = new LineFeed();
  for (;;) {
    const line = await feed.next();
    if (line === null) return;
    await emit(decide(line));
  }
}

run();
