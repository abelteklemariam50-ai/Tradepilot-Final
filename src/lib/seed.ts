import { db } from "@/db";
import { accounts, dailyNotes, tags, templates, tradeTags, trades } from "@/db/schema";
import { calculatePnl, calculateRMultiple, dateKey } from "./trade-math";
import { ensureSchema } from "./bootstrap-schema";
import type { TradeDirection } from "./types";

let seedPromise: Promise<void> | null = null;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeChartScreenshot(seed: number, positive: boolean): string {
  const rand = mulberry32(seed);
  const color = positive ? "#10b981" : "#f43f5e";
  const bars: string[] = [];
  let y = 110;
  for (let i = 0; i < 34; i++) {
    const x = 28 + i * 14;
    const delta = (rand() - 0.48) * 26 + (positive ? -1.6 : 1.6);
    const next = Math.max(35, Math.min(160, y + delta));
    const top = Math.min(y, next);
    const height = Math.max(4, Math.abs(next - y));
    bars.push(
      `<rect x="${x}" y="${top.toFixed(1)}" width="8" height="${height.toFixed(1)}" rx="1.5" fill="${
        next < y ? "#10b981" : "#f43f5e"
      }" opacity="0.85"/>`,
    );
    y = next;
  }
  const linePath = positive ? "M28 135 L120 108 L230 84 L365 52 L490 38" : "M28 45 L130 72 L250 88 L370 120 L490 145";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="200" viewBox="0 0 520 200">
    <rect width="520" height="200" rx="12" fill="#0b1220"/>
    <g stroke="#1e293b" stroke-width="1">${Array.from({ length: 5 }, (_, i) => `<line x1="0" y1="${35 + i * 32}" x2="520" y2="${35 + i * 32}"/>`).join("")}</g>
    ${bars.join("")}
    <path d="${linePath}" fill="none" stroke="${color}" stroke-width="2.2" stroke-dasharray="5 4" opacity="0.9"/>
    <circle cx="490" cy="${positive ? 38 : 145}" r="4" fill="${color}"/>
    <text x="16" y="22" fill="#94a3b8" font-family="Arial" font-size="11">EURUSD · M15 · Trade Setup</text>
    <text x="430" y="22" fill="${color}" font-family="Arial" font-size="11" font-weight="bold">${positive ? "+2.1R" : "-0.9R"}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

const SYMBOLS = [
  { symbol: "EURUSD", base: 1.0842, step: 0.0001, riskSteps: 13, lots: [0.1, 0.15, 0.2, 0.25], weight: 22 },
  { symbol: "GBPUSD", base: 1.2685, step: 0.0001, riskSteps: 16, lots: [0.08, 0.12, 0.18], weight: 15 },
  { symbol: "XAUUSD", base: 2384.0, step: 0.1, riskSteps: 55, lots: [0.08, 0.12, 0.2], weight: 20 },
  { symbol: "USDJPY", base: 151.35, step: 0.01, riskSteps: 18, lots: [0.1, 0.15, 0.2], weight: 11 },
  { symbol: "NAS100", base: 19340, step: 1, riskSteps: 48, lots: [0.3, 0.5, 0.8], weight: 11 },
  { symbol: "BTCUSD", base: 68240, step: 1, riskSteps: 420, lots: [0.05, 0.08, 0.12], weight: 9 },
  { symbol: "AUDUSD", base: 0.6584, step: 0.0001, riskSteps: 11, lots: [0.1, 0.2, 0.3], weight: 12 },
] as const;

const WIN_NOTES = [
  "Waited for the London session sweep before entering. Price reacted exactly at the liquidity pool and ran to the opposing 2R target. Patience paid off — stick to waiting for confirmation.",
  "Clean trend pullback into the 20 EMA with higher-timeframe alignment. Trailed stop below the previous swing once price hit 1R. Execution was textbook.",
  "Took the NY open reversal after the initial drive failed to hold. Sized correctly and let the winner breathe instead of banking early.",
  "Setup matched the checklist: clear invalidation, fresh level, and good R:R. Kept emotions out and followed the plan without interfering.",
  "Breakout retest held with strong momentum. Added nothing, moved stop to breakeven at 1R, and let the market come to target.",
];

const LOSS_NOTES = [
  "Entered before the candle closed — jumped the gun on the breakout and got stopped on the wick. Need to wait for confirmation close.",
  "Chased the move after missing the first entry. Price had already extended and I paid for it. No trades after a missed setup.",
  "Tightened my stop out of fear during a normal pullback. The original invalidation was never hit. Let the setup work.",
  "News was 15 minutes away and I traded through it. Avoid entering within 30 minutes of high-impact releases.",
  "Size was larger than usual after two wins — revenge/confidence creep. Reset to baseline risk on the next session.",
  "Valid setup that simply didn't play out. Loss was within the plan at -1R, no complaints about execution.",
];

const MOODS = ["Focused", "Calm", "Confident", "Patient", "Anxious", "Frustrated"];

async function seed() {
  await ensureSchema();
  const existing = await db.select({ id: accounts.id }).from(accounts).limit(1);
  if (existing.length > 0) return;

  const rand = mulberry32(20260419);

  const [mainAccount, propAccount] = await db
    .insert(accounts)
    .values([
      {
        name: "Main FX Account",
        broker: "MetaTrader 5",
        currency: "USD",
        initialBalance: 25000,
        color: "#38bdf8",
      },
      {
        name: "50K Prop Challenge",
        broker: "TradeLocker",
        currency: "USD",
        initialBalance: 50000,
        color: "#a78bfa",
      },
    ])
    .returning();

  const insertedTags = await db
    .insert(tags)
    .values([
      { name: "London Breakout", group: "strategy", color: "#38bdf8" },
      { name: "NY Open Reversal", group: "strategy", color: "#818cf8" },
      { name: "Trend Pullback", group: "strategy", color: "#2dd4bf" },
      { name: "Range Scalp", group: "strategy", color: "#fbbf24" },
      { name: "Liquidity Sweep", group: "strategy", color: "#f472b6" },
      { name: "Chasing Entry", group: "mistake", color: "#fb7185" },
      { name: "Early Stop", group: "mistake", color: "#f97316" },
      { name: "Oversized", group: "mistake", color: "#ef4444" },
      { name: "Traded News", group: "mistake", color: "#e879f9" },
      { name: "Clean Execution", group: "execution", color: "#34d399" },
      { name: "Moved Stop to BE", group: "execution", color: "#10b981" },
      { name: "FOMO", group: "psychology", color: "#f59e0b" },
      { name: "Patient", group: "psychology", color: "#22d3ee" },
      { name: "Revenge Mode", group: "psychology", color: "#f43f5e" },
    ])
    .returning();

  const tagByName = new Map(insertedTags.map((t) => [t.name, t.id]));
  const strategyNames = ["London Breakout", "NY Open Reversal", "Trend Pullback", "Range Scalp", "Liquidity Sweep"];
  const mistakeNames = ["Chasing Entry", "Early Stop", "Oversized", "Traded News"];

  await db.insert(templates).values([
    {
      name: "Pre-Market Routine",
      category: "daily",
      content:
        "## Market Context\n- Session bias:\n- Key levels:\n- High-impact news:\n\n## Trade Plan\n- Setups to watch:\n- Max daily risk:\n- Rules for today:\n\n## Mindset Check\n- Sleep / energy:\n- Emotional state:",
    },
    {
      name: "Post-Session Review",
      category: "daily",
      content:
        "## What went well\n- \n\n## What didn't go well\n- \n\n## Mistakes to fix tomorrow\n- \n\n## One rule for next session\n- ",
    },
    {
      name: "Weekly Review",
      category: "daily",
      content:
        "## Weekly Summary\n- Net P&L:\n- Trades taken:\n- Best setup:\n- Costliest mistake:\n\n## Adjustments for next week\n- ",
    },
    {
      name: "Trade Review Checklist",
      category: "trade",
      content:
        "## Thesis\n- Why did I enter?\n- What invalidates the idea?\n\n## Execution\n- Entry timing:\n- Stop placement:\n- Position size:\n\n## Reflection\n- Did I follow the plan?\n- Lesson carried forward:",
    },
  ]);

  const totalSymbolsWeight = SYMBOLS.reduce((s, x) => s + x.weight, 0);
  function pickSymbol() {
    let r = rand() * totalSymbolsWeight;
    for (const item of SYMBOLS) {
      r -= item.weight;
      if (r <= 0) return item;
    }
    return SYMBOLS[0];
  }

  const tradeRows: (typeof trades.$inferInsert)[] = [];
  const tradeTagPairs: { idx: number; tagId: number }[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  // ~115 days of trading history, weekdays only, 1-3 trades on active days
  for (let daysAgo = 115; daysAgo >= 1; daysAgo--) {
    const day = new Date(today.getTime() - daysAgo * 86400000);
    const dow = day.getUTCDay();
    if (dow === 0 || dow === 6) continue;
    // Skip a few days (holidays / no-trade days)
    if (rand() < 0.28) continue;

    const count = rand() < 0.52 ? 1 : rand() < 0.85 ? 2 : 3;
    const dayBias = rand() < 0.56 ? 1 : -1; // slight directional regimes

    for (let i = 0; i < count; i++) {
      const sym = pickSymbol();
      const direction: TradeDirection =
        rand() < 0.52 + dayBias * 0.08 ? "long" : "short";
      const isWin = rand() < (daysAgo < 35 ? 0.58 : 0.54);
      const targetR = isWin ? 0.85 + rand() * 2.15 : -(0.55 + rand() * 0.65);
      const riskSteps = sym.riskSteps * (0.85 + rand() * 0.35);
      const riskDistance = riskSteps * sym.step;
      const entryPrice = sym.base * (0.94 + rand() * 0.12);
      const stopLoss = direction === "long" ? entryPrice - riskDistance : entryPrice + riskDistance;
      const exitPrice = direction === "long"
        ? entryPrice + targetR * riskDistance
        : entryPrice - targetR * riskDistance;
      const lotSize = sym.lots[Math.floor(rand() * sym.lots.length)];
      const commission = Math.round((0.8 + rand() * 2.2) * lotSize * 100) / 100;
      const swap = Math.round((rand() - 0.55) * 1.4 * lotSize * 100) / 100;

      const pnl = calculatePnl({
        entryPrice,
        exitPrice,
        lotSize,
        direction,
        symbol: sym.symbol,
        commission,
        swap,
      });
      const rMultiple = calculateRMultiple({
        entryPrice,
        exitPrice,
        stopLoss,
        lotSize,
        direction,
        symbol: sym.symbol,
        pnl,
      });

      const hour = [7, 8, 9, 10, 12, 13, 14, 15, 16][Math.floor(rand() * 9)];
      const minute = Math.floor(rand() * 60);
      const entryAt = new Date(
        Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hour, minute),
      );
      const durationMin = Math.round(12 + rand() * (isWin ? 190 : 95));
      const exitAt = new Date(entryAt.getTime() + durationMin * 60000);
      const accountId = rand() < 0.78 ? mainAccount.id : propAccount.id;

      const strategy = strategyNames[Math.floor(rand() * strategyNames.length)];
      const mistake = !isWin && rand() < 0.62 ? mistakeNames[Math.floor(rand() * mistakeNames.length)] : null;
      const tagsForTrade: number[] = [tagByName.get(strategy)!];
      if (mistake) tagsForTrade.push(tagByName.get(mistake)!);
      if (isWin && rand() < 0.5) tagsForTrade.push(tagByName.get("Clean Execution")!);
      if (isWin && rand() < 0.35) tagsForTrade.push(tagByName.get("Moved Stop to BE")!);
      if (mistake === "Chasing Entry" && rand() < 0.6) tagsForTrade.push(tagByName.get("FOMO")!);
      if (mistake === "Oversized" && rand() < 0.5) tagsForTrade.push(tagByName.get("Revenge Mode")!);
      if (isWin && rand() < 0.22) tagsForTrade.push(tagByName.get("Patient")!);

      const notePool = isWin ? WIN_NOTES : LOSS_NOTES;
      const notes = rand() < 0.86 ? notePool[Math.floor(rand() * notePool.length)] : "";
      const rating = rand() < 0.8 ? (isWin ? (rand() < 0.7 ? 4 : 5) : rand() < 0.5 ? 2 : 3) : null;
      const screenshot =
        daysAgo < 45 && rand() < 0.22 ? makeChartScreenshot(daysAgo * 31 + i, isWin) : null;

      const idx = tradeRows.length;
      tradeRows.push({
        accountId,
        symbol: sym.symbol,
        direction,
        entryPrice: Number(entryPrice.toFixed(5)),
        exitPrice: Number(exitPrice.toFixed(5)),
        stopLoss: Number(stopLoss.toFixed(5)),
        takeProfit: Number((direction === "long" ? entryPrice + 2 * riskDistance : entryPrice - 2 * riskDistance).toFixed(5)),
        lotSize,
        entryAt,
        exitAt,
        commission,
        swap,
        pnl: Number(pnl.toFixed(2)),
        rMultiple: rMultiple === null ? null : Number(rMultiple.toFixed(2)),
        notes,
        screenshot,
        rating,
        status: "closed",
      });
      for (const tagId of tagsForTrade) tradeTagPairs.push({ idx, tagId });
    }
  }

  const insertedTrades = await db.insert(trades).values(tradeRows).returning({ id: trades.id });
  const pairs = tradeTagPairs
    .filter((p) => insertedTrades[p.idx])
    .map((p) => ({ tradeId: insertedTrades[p.idx].id, tagId: p.tagId }));
  // dedupe pairs
  const uniquePairs = [...new Map(pairs.map((p) => [`${p.tradeId}-${p.tagId}`, p])).values()];
  if (uniquePairs.length) await db.insert(tradeTags).values(uniquePairs);

  const noteContents = [
    "Pre-market: DXY softer into the London open, EURUSD holding above the overnight range high. Focus on breakout retests only, no chasing. Risk capped at 1% today.\n\nPost-session: Took two clean setups, skipped the noisy mid-session chop. Good discipline.",
    "Market was choppy and ranged most of the day. Waited for the NY open liquidity sweep and got a textbook reversal on XAUUSD. Stayed flat during the news spike.",
    "Felt rushed after a small loss and forced an entry in the middle of the range. Classic FOMO. Tomorrow: maximum two trades per session and a mandatory 15-minute pause after any loss.",
    "Strong trend day on NAS100. Pullback to VWAP offered a low-risk long with a tight invalidation. Held through the initial retrace and let target hit.",
    "Reviewing last week: my best trades all came from waiting for the first 30 minutes of London to establish direction. My losses were all early entries before confirmation.",
    "Today's rule: if the setup isn't there by 11:00 UTC, no trade. Ended up taking one A+ setup and walking away. Best P&L day of the month with only one entry.",
    "Session notes: Bitcoin volatility picked up unexpectedly. Reduced size to half of normal and treated it as a learning session rather than pushing for P&L.",
    "Mindset was flat after poor sleep. Recognized it pre-market and set a reduced risk budget. Kept execution mechanical and avoided revenge trading.",
    "London breakout failed on GBPUSD and stopped cleanly. Took the loss, waited for the NY reversal setup, and recovered more than the loss with a 2.2R winner.",
  ];

  const noteDays = new Set<string>();
  for (let daysAgo = 100; daysAgo >= 1; daysAgo--) {
    const day = new Date(today.getTime() - daysAgo * 86400000);
    const dow = day.getUTCDay();
    if (dow === 0 || dow === 6) continue;
    if (rand() < 0.68) continue;
    const noteDate = dateKey(day);
    if (noteDays.has(noteDate)) continue;
    noteDays.add(noteDate);
    const rating = 1 + Math.floor(rand() * 5);
    await db.insert(dailyNotes).values({
      accountId: rand() < 0.82 ? mainAccount.id : propAccount.id,
      noteDate,
      content: noteContents[Math.floor(rand() * noteContents.length)],
      mood: MOODS[Math.floor(rand() * MOODS.length)],
      mindsetRating: rating,
      lessons:
        rating >= 4
          ? "Patience and waiting for confirmation continues to be the biggest edge."
          : "Slow down after a loss. Review the checklist before clicking buy or sell.",
      screenshot: null,
    });
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}
