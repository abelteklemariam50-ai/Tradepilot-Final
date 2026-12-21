import { eq } from "drizzle-orm";
import { db } from "@/db";
import { tradeTags, trades } from "@/db/schema";
import { parseTradePayload } from "@/lib/trade-input";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const tradeId = Number(id);
    if (!Number.isInteger(tradeId)) return Response.json({ error: "Invalid id" }, { status: 400 });
    const [existing] = await db.select().from(trades).where(eq(trades.id, tradeId)).limit(1);
    if (!existing) return Response.json({ error: "Trade not found" }, { status: 404 });

    const body = (await request.json()) as Record<string, unknown>;
    // Allow partial updates (e.g. quick note / rating / tag edits from the drawer)
    const isPartial = body.partial === true;
    let row: Partial<typeof trades.$inferInsert>;
    let tagIds: number[] | undefined;

    if (isPartial) {
      row = {};
      if (body.notes !== undefined) row.notes = String(body.notes).slice(0, 30000);
      if (body.rating !== undefined) {
        const r = body.rating === null ? null : Number(body.rating);
        row.rating = r && r >= 1 && r <= 5 ? Math.round(r) : null;
      }
      if (body.screenshot !== undefined) {
        row.screenshot =
          typeof body.screenshot === "string" && body.screenshot.startsWith("data:image/")
            ? body.screenshot.slice(0, 2000000)
            : null;
      }
      if (Array.isArray(body.tagIds)) {
        tagIds = [...new Set(body.tagIds.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0))];
      }
    } else {
      const parsed = parseTradePayload(
        { ...existing, ...body, accountId: body.accountId ?? existing.accountId },
        existing.accountId,
      );
      tagIds = parsed.tagIds;
      const { tagIds: _ignored, ...fullRow } = parsed;
      row = fullRow;
    }

    if (Object.keys(row).length) {
      await db.update(trades).set(row).where(eq(trades.id, tradeId));
    }
    if (tagIds !== undefined) {
      await db.delete(tradeTags).where(eq(tradeTags.tradeId, tradeId));
      if (tagIds.length) {
        await db.insert(tradeTags).values(tagIds.map((tagId) => ({ tradeId, tagId })));
      }
    }
    const [updated] = await db.select().from(trades).where(eq(trades.id, tradeId)).limit(1);
    return Response.json({ trade: { ...updated, tagIds: tagIds ?? undefined } });
  } catch (error) {
    console.error("update trade failed", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to update trade" },
      { status: 400 },
    );
  }
}

export async function DELETE(_request: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const tradeId = Number(id);
    if (!Number.isInteger(tradeId)) return Response.json({ error: "Invalid id" }, { status: 400 });
    await db.delete(trades).where(eq(trades.id, tradeId));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("delete trade failed", error);
    return Response.json({ error: "Failed to delete trade" }, { status: 500 });
  }
}
