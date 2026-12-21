import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { dailyNotes } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const accountId = Number(body.accountId);
    const noteDate = String(body.noteDate ?? "").trim();
    if (!Number.isInteger(accountId) || !/^\d{4}-\d{2}-\d{2}$/.test(noteDate)) {
      return Response.json({ error: "Valid accountId and noteDate are required" }, { status: 400 });
    }
    const values = {
      content: String(body.content ?? "").slice(0, 50000),
      mood: String(body.mood ?? "Focused").slice(0, 40),
      mindsetRating: Math.max(1, Math.min(5, Math.round(Number(body.mindsetRating ?? 3) || 3))),
      lessons: String(body.lessons ?? "").slice(0, 20000),
      screenshot:
        typeof body.screenshot === "string" && body.screenshot.startsWith("data:image/")
          ? body.screenshot.slice(0, 2000000)
          : null,
      updatedAt: new Date(),
    };

    const [existing] = await db
      .select()
      .from(dailyNotes)
      .where(and(eq(dailyNotes.accountId, accountId), eq(dailyNotes.noteDate, noteDate)))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(dailyNotes)
        .set(values)
        .where(eq(dailyNotes.id, existing.id))
        .returning();
      return Response.json({ note: updated });
    }
    const [created] = await db
      .insert(dailyNotes)
      .values({ accountId, noteDate, ...values })
      .returning();
    return Response.json({ note: created }, { status: 201 });
  } catch (error) {
    console.error("save daily note failed", error);
    return Response.json({ error: "Failed to save daily note" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = Number(url.searchParams.get("id"));
    if (!Number.isInteger(id)) return Response.json({ error: "Invalid id" }, { status: 400 });
    await db.delete(dailyNotes).where(eq(dailyNotes.id, id));
    return Response.json({ ok: true });
  } catch (error) {
    console.error("delete daily note failed", error);
    return Response.json({ error: "Failed to delete note" }, { status: 500 });
  }
}
