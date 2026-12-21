import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts, tradeTags, trades } from "@/db/schema";
import { parseTradePayload } from "@/lib/trade-input";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const [firstAccount] = await db.select({ id: accounts.id }).from(accounts).orderBy(asc(accounts.id)).limit(1);
    if (!firstAccount) return Response.json({ error: "Create an account first" }, { status: 400 });

    const parsed = parseTradePayload(body, firstAccount.id);
    const [accountExists] = await db
      .select({ id: accounts.id })
      .from(accounts)
      .where(eq(accounts.id, parsed.accountId))
      .limit(1);
    if (!accountExists) return Response.json({ error: "Account not found" }, { status: 400 });

    const { tagIds, ...row } = parsed;
    const [created] = await db.insert(trades).values(row).returning();
    if (tagIds.length) {
      await db.insert(tradeTags).values(tagIds.map((tagId) => ({ tradeId: created.id, tagId })));
    }
    return Response.json({ trade: { ...created, tagIds } }, { status: 201 });
  } catch (error) {
    console.error("create trade failed", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to create trade" },
      { status: 400 },
    );
  }
}
