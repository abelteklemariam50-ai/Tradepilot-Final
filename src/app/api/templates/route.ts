import { db } from "@/db";
import { templates } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const content = String(body.content ?? "").trim();
    if (!name || !content) {
      return Response.json({ error: "Name and content are required" }, { status: 400 });
    }
    const [created] = await db
      .insert(templates)
      .values({
        name,
        content,
        category: body.category === "trade" ? "trade" : "daily",
      })
      .returning();
    return Response.json({ template: created }, { status: 201 });
  } catch (error) {
    console.error("create template failed", error);
    return Response.json({ error: "Failed to create template" }, { status: 500 });
  }
}
