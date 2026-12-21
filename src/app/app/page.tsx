import { ensureSeeded } from "@/lib/seed";
import { loadWorkspace } from "@/lib/workspace";
import { Workspace, type TabKey } from "@/components/Workspace";

export const dynamic = "force-dynamic";

const VALID_TABS = new Set<TabKey>([
  "dashboard",
  "journal",
  "daily",
  "calendar",
  "analytics",
  "accounts",
  "settings",
]);

export default async function AppWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await ensureSeeded();
  const [initialData, params] = await Promise.all([loadWorkspace(), searchParams]);
  const requested = params.tab as TabKey | undefined;
  const initialTab: TabKey = requested && VALID_TABS.has(requested) ? requested : "dashboard";
  return <Workspace initialData={initialData} initialTab={initialTab} />;
}
