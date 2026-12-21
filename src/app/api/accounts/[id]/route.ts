import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/schema";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const accountId = Number(id);
    if (!Number.isInteger(accountId)) return Response.json({ error: "Invalid id" }, { status: 400 });
    const body = await request.json();
    const updates: Partial<typeof accounts.$inferInsert> = {};
    if (body.name !== undefined) updates.name = String(body.name).trim() || "Untitled Account";
    if (body.broker !== undefined) updates.broker = String(body.broker).trim() || "Manual";
    if (body.currency !== undefined) updates.currency = String(body.currency).trim().toUpperCase() || "USD";
    if (body.initialBalance !== undefined) updates.initialBalance = Number(body.initialBalance) || 0;
    if (body.color !== undefined) updates.color = String(body.color);
    const [updated] = await db
      .update(accounts)
      .set(updates)
      .where(eq(accounts.id, accountId))
      .returning();
    if (!updated) return Response.json({ error: "Account not found" }, { status: 404 });
    return Response.json({ account: updated });
  } catch (error) {
    console.error("update account failed", error);
    return Response.json({ error: "Failed to update account" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const accountId = Number(id);
    if (!Number.isInteger(accountId)) return Response.json({ error: "Invalid id" }, { status: 400 });
    await db.delete(accounts).where(eq(accounts.id, accountId));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("delete account failed", error);
    return Response.json({ error: "Failed to delete account" }, { status: 500 });
  }
}
