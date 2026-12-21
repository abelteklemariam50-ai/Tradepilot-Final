import { eq } from "drizzle-orm";
import { db } from "@/db";
import { tags } from "@/db/schema";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const tagId = Number(id);
    if (!Number.isInteger(tagId)) return Response.json({ error: "Invalid id" }, { status: 400 });
    const body = await request.json();
    const updates: Partial<typeof tags.$inferInsert> = {};
    if (body.name !== undefined) updates.name = String(body.name).trim() || "Untitled Tag";
    if (body.color !== undefined) updates.color = String(body.color);
    if (body.group !== undefined) updates.group = String(body.group);
    const [updated] = await db.update(tags).set(updates).where(eq(tags.id, tagId)).returning();
    if (!updated) return Response.json({ error: "Tag not found" }, { status: 404 });
    return Response.json({ tag: updated });
  } catch (error) {
    console.error("update tag failed", error);
    return Response.json({ error: "Failed to update tag" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const tagId = Number(id);
    if (!Number.isInteger(tagId)) return Response.json({ error: "Invalid id" }, { status: 400 });
    await db.delete(tags).where(eq(tags.id, tagId));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("delete tag failed", error);
    return Response.json({ error: "Failed to delete tag" }, { status: 500 });
  }
}
