import {
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const accounts = pgTable("accounts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  broker: text("broker").notNull().default("Manual"),
  currency: text("currency").notNull().default("USD"),
  initialBalance: doublePrecision("initial_balance").notNull().default(10000),
  color: text("color").notNull().default("#38bdf8"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const trades = pgTable(
  "trades",
  {
    id: serial("id").primaryKey(),
    accountId: integer("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    direction: text("direction").notNull().default("long"),
    entryPrice: doublePrecision("entry_price").notNull(),
    exitPrice: doublePrecision("exit_price").notNull(),
    stopLoss: doublePrecision("stop_loss"),
    takeProfit: doublePrecision("take_profit"),
    lotSize: doublePrecision("lot_size").notNull().default(0.1),
    entryAt: timestamp("entry_at", { withTimezone: true }).notNull(),
    exitAt: timestamp("exit_at", { withTimezone: true }).notNull(),
    commission: doublePrecision("commission").notNull().default(0),
    swap: doublePrecision("swap").notNull().default(0),
    pnl: doublePrecision("pnl").notNull(),
    rMultiple: doublePrecision("r_multiple"),
    notes: text("notes").notNull().default(""),
    screenshot: text("screenshot"),
    rating: integer("rating"),
    status: text("status").notNull().default("closed"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("trades_account_idx").on(table.accountId),
    index("trades_entry_at_idx").on(table.entryAt),
  ],
);

export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  group: text("group").notNull().default("strategy"),
  color: text("color").notNull().default("#38bdf8"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tradeTags = pgTable(
  "trade_tags",
  {
    tradeId: integer("trade_id")
      .notNull()
      .references(() => trades.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.tradeId, table.tagId] })],
);

export const dailyNotes = pgTable(
  "daily_notes",
  {
    id: serial("id").primaryKey(),
    accountId: integer("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    noteDate: date("note_date").notNull(),
    content: text("content").notNull().default(""),
    mood: text("mood").notNull().default("Focused"),
    mindsetRating: integer("mindset_rating").notNull().default(3),
    lessons: text("lessons").notNull().default(""),
    screenshot: text("screenshot"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("daily_notes_lookup_idx").on(table.accountId, table.noteDate)],
);

export const templates = pgTable("templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("daily"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
