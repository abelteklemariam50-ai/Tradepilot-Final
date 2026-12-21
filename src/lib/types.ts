export type TradeDirection = "long" | "short";
export type TagGroup = "strategy" | "mistake" | "execution" | "psychology";

export interface Account {
  id: number;
  name: string;
  broker: string;
  currency: string;
  initialBalance: number;
  color: string;
  createdAt: string;
}

export interface Trade {
  id: number;
  accountId: number;
  symbol: string;
  direction: TradeDirection;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number | null;
  takeProfit: number | null;
  lotSize: number;
  entryAt: string;
  exitAt: string;
  commission: number;
  swap: number;
  pnl: number;
  rMultiple: number | null;
  notes: string;
  screenshot: string | null;
  rating: number | null;
  status: string;
  tagIds: number[];
}

export interface Tag {
  id: number;
  name: string;
  group: TagGroup;
  color: string;
}

export interface DailyNote {
  id: number;
  accountId: number;
  noteDate: string;
  content: string;
  mood: string;
  mindsetRating: number;
  lessons: string;
  screenshot: string | null;
  updatedAt: string;
}

export interface JournalTemplate {
  id: number;
  name: string;
  content: string;
  category: "daily" | "trade";
}

export interface WorkspaceData {
  accounts: Account[];
  trades: Trade[];
  tags: Tag[];
  dailyNotes: DailyNote[];
  templates: JournalTemplate[];
}

export type DateRangeKey = "all" | "7d" | "30d" | "90d" | "ytd" | "custom";

export interface DateRange {
  key: DateRangeKey;
  from: string | null;
  to: string | null;
}

export interface TradeMetrics {
  netPnl: number;
  grossProfit: number;
  grossLoss: number;
  totalTrades: number;
  wins: number;
  losses: number;
  breakeven: number;
  winRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  payoffRatio: number;
  expectancy: number;
  avgR: number;
  totalR: number;
  largestWin: number;
  largestLoss: number;
  maxDrawdown: number;
  maxDrawdownPct: number;
  avgDurationMinutes: number;
  totalCommission: number;
  totalSwap: number;
  bestDay: { date: string; pnl: number } | null;
  worstDay: { date: string; pnl: number } | null;
  currentStreak: { count: number; type: "win" | "loss" } | null;
  longPnl: number;
  shortPnl: number;
  longWinRate: number;
  shortWinRate: number;
}

export interface EquityPoint {
  date: string;
  equity: number;
  pnl: number;
  cumulativePnl: number;
  drawdown: number;
  drawdownPct: number;
  tradeCount: number;
}

export interface CalendarDay {
  date: string;
  pnl: number;
  trades: number;
  wins: number;
  losses: number;
  hasNote: boolean;
}

export interface BreakdownRow {
  label: string;
  trades: number;
  pnl: number;
  winRate: number;
  avgR: number;
  color?: string;
}

export interface Insight {
  id: string;
  title: string;
  body: string;
  tone: "positive" | "negative" | "neutral";
}

export interface AnalyticsResult {
  metrics: TradeMetrics;
  equityCurve: EquityPoint[];
  dailyPnl: CalendarDay[];
  bySymbol: BreakdownRow[];
  byTag: BreakdownRow[];
  byDirection: BreakdownRow[];
  bySession: BreakdownRow[];
  byMonth: BreakdownRow[];
  rBuckets: { label: string; count: number }[];
  insights: Insight[];
}
