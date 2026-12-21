import { db } from "@/db";
import { tags } from "@/db/schema";

export const dynamic = "force-dynamic";

const VALID_GROUPS = new Set(["strategy", "mistake", "execution", "psychology"]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    if (!name) return Response.json({ error: "Tag name is required" }, { status: 400 });
    const group = VALID_GROUPS.has(String(body.group)) ? String(body.group) : "strategy";
    const [created] = await db
      .insert(tags)
      .values({
        name,
        group,
        color: String(body.color ?? "#38bdf8"),
      })
      .returning();
    return Response.json({ tag: created }, { status: 201 });
  } catch (error) {
    console.error("create tag failed", error);
    return Response.json({ error: "Failed to create tag" }, { status: 500 });
  }
}
