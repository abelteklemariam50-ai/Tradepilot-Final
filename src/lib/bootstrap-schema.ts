import { pool } from "@/db";

/**
 * Creates all TradePilot tables if they don't exist yet, so a fresh
 * deployment only needs a DATABASE_URL — no manual migration step.
 * Names match the Drizzle schema so `drizzle-kit push` stays a no-op.
 */
const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS "accounts" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "broker" text DEFAULT 'Manual' NOT NULL,
  "currency" text DEFAULT 'USD' NOT NULL,
  "initial_balance" double precision DEFAULT 10000 NOT NULL,
  "color" text DEFAULT '#38bdf8' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "trades" (
  "id" serial PRIMARY KEY NOT NULL,
  "account_id" integer NOT NULL,
  "symbol" text NOT NULL,
  "direction" text DEFAULT 'long' NOT NULL,
  "entry_price" double precision NOT NULL,
  "exit_price" double precision NOT NULL,
  "stop_loss" double precision,
  "take_profit" double precision,
  "lot_size" double precision DEFAULT 0.1 NOT NULL,
  "entry_at" timestamp with time zone NOT NULL,
  "exit_at" timestamp with time zone NOT NULL,
  "commission" double precision DEFAULT 0 NOT NULL,
  "swap" double precision DEFAULT 0 NOT NULL,
  "pnl" double precision NOT NULL,
  "r_multiple" double precision,
  "notes" text DEFAULT '' NOT NULL,
  "screenshot" text,
  "rating" integer,
  "status" text DEFAULT 'closed' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "trades_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE cascade
);
CREATE INDEX IF NOT EXISTS "trades_account_idx" ON "trades" ("account_id");
CREATE INDEX IF NOT EXISTS "trades_entry_at_idx" ON "trades" ("entry_at");

CREATE TABLE IF NOT EXISTS "tags" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "group" text DEFAULT 'strategy' NOT NULL,
  "color" text DEFAULT '#38bdf8' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "trade_tags" (
  "trade_id" integer NOT NULL,
  "tag_id" integer NOT NULL,
  CONSTRAINT "trade_tags_trade_id_tag_id_pk" PRIMARY KEY ("trade_id", "tag_id"),
  CONSTRAINT "trade_tags_trade_id_trades_id_fk" FOREIGN KEY ("trade_id") REFERENCES "trades"("id") ON DELETE cascade,
  CONSTRAINT "trade_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE cascade
);

CREATE TABLE IF NOT EXISTS "daily_notes" (
  "id" serial PRIMARY KEY NOT NULL,
  "account_id" integer NOT NULL,
  "note_date" date NOT NULL,
  "content" text DEFAULT '' NOT NULL,
  "mood" text DEFAULT 'Focused' NOT NULL,
  "mindset_rating" integer DEFAULT 3 NOT NULL,
  "lessons" text DEFAULT '' NOT NULL,
  "screenshot" text,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "daily_notes_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE cascade
);
CREATE INDEX IF NOT EXISTS "daily_notes_lookup_idx" ON "daily_notes" ("account_id", "note_date");

CREATE TABLE IF NOT EXISTS "templates" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "content" text NOT NULL,
  "category" text DEFAULT 'daily' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
`;

export async function ensureSchema(): Promise<void> {
  await pool.query(SCHEMA_SQL);
}
