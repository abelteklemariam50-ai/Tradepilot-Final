import { ensureSeeded } from "@/lib/seed";
import { loadWorkspace } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSeeded();
    const data = await loadWorkspace();
    return Response.json(data);
  } catch (error) {
    console.error("bootstrap failed", error);
    return Response.json({ error: "Failed to load workspace" }, { status: 500 });
  }
}
