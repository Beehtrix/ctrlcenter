import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/config";
import { requireAdminViewer } from "@/lib/api-auth";
import { mayRunActions } from "@/lib/accounts";
import { STREAMS_PATH } from "@/lib/admin-nav";
import { getMonitorSnapshot } from "@/lib/monitor";
import { combinedStreams } from "@/lib/streams";
import StreamsPage from "@/components/monitor/StreamsPage";

export const metadata: Metadata = { title: "Streams — Integrations" };

// Everything playing now across Plex, Tautulli and Jellyfin (#721), the page
// the Integrations deck's Streams tile opens. Gated as the Integrations page
// is, and fed from the same snapshot (/api/monitor), which it then polls.
export default async function Page() {
  const viewer = await requireAdminViewer(STREAMS_PATH);
  const site = await getSiteConfig();
  const snapshot = await getMonitorSnapshot(site.integrations, mayRunActions(viewer.account, viewer.session));
  return <StreamsPage initial={combinedStreams(snapshot)} />;
}
