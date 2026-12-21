import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { accounts, dailyNotes, tags, templates, tradeTags, trades } from "@/db/schema";
import type { TagGroup, TradeDirection, WorkspaceData } from "./types";

export async function loadWorkspace(): Promise<WorkspaceData> {
  const [accountRows, tradeRows, tagRows, noteRows, templateRows, pairRows] = await Promise.all([
    db.select().from(accounts).orderBy(asc(accounts.id)),
    db.select().from(trades).orderBy(desc(trades.entryAt)),
    db.select().from(tags).orderBy(asc(tags.id)),
    db.select().from(dailyNotes).orderBy(desc(dailyNotes.noteDate)),
    db.select().from(templates).orderBy(asc(templates.id)),
    db.select().from(tradeTags),
  ]);

  const tagIdsByTrade = new Map<number, number[]>();
  for (const p of pairRows) {
    const arr = tagIdsByTrade.get(p.tradeId) ?? [];
    arr.push(p.tagId);
    tagIdsByTrade.set(p.tradeId, arr);
  }

  return {
    accounts: accountRows.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
    trades: tradeRows.map((t) => ({
      ...t,
      direction: t.direction as TradeDirection,
      entryAt: t.entryAt.toISOString(),
      exitAt: t.exitAt.toISOString(),
      createdAt: t.createdAt.toISOString(),
      tagIds: tagIdsByTrade.get(t.id) ?? [],
    })),
    tags: tagRows.map((t) => ({ ...t, group: t.group as TagGroup })),
    dailyNotes: noteRows.map((n) => ({ ...n, updatedAt: n.updatedAt.toISOString() })),
    templates: templateRows.map((t) => ({
      ...t,
      category: t.category as "daily" | "trade",
    })),
  };
}
