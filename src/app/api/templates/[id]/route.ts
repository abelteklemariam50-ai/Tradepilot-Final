import { eq } from "drizzle-orm";
import { db } from "@/db";
import { templates } from "@/db/schema";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const templateId = Number(id);
    if (!Number.isInteger(templateId)) return Response.json({ error: "Invalid id" }, { status: 400 });
    await db.delete(templates).where(eq(templates.id, templateId));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("delete template failed", error);
    return Response.json({ error: "Failed to delete template" }, { status: 500 });
  }
}
