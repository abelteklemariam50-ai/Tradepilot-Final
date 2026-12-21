import { db } from "@/db";
import { accounts } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    if (!name) return Response.json({ error: "Account name is required" }, { status: 400 });
    const [created] = await db
      .insert(accounts)
      .values({
        name,
        broker: String(body.broker ?? "Manual").trim() || "Manual",
        currency: String(body.currency ?? "USD").trim().toUpperCase() || "USD",
        initialBalance: Number(body.initialBalance ?? 10000) || 10000,
        color: String(body.color ?? "#38bdf8"),
      })
      .returning();
    return Response.json({ account: created }, { status: 201 });
  } catch (error) {
    console.error("create account failed", error);
    return Response.json({ error: "Failed to create account" }, { status: 500 });
  }
}
