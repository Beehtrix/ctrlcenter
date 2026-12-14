"use client";

import { useCallback, useState } from "react";
import type { AppStatus, StatusResponse } from "@/lib/status";
import { usePolling } from "@/components/usePolling";

// As often as the status checks themselves can run.
const STATUS_POLL_MS = 60_000;

// Each app's live state, by id: for the Apps list and an app's editor (#585),
// and the Checks table (#589). Polls only while the status checks are on.
export function useAppStatuses(enabled: boolean): Map<string, AppStatus> {
  return useLiveAppStatuses(enabled).statuses;
}

// The same, with `recheck`, for an editor that has just saved a change to
// how an app is checked (#895): the result it holds was the old check's, so
// it's dropped (the app reads as waiting for its first check) and asked for
// again at once, which /api/status answers with a check of the app as saved.
export function useLiveAppStatuses(enabled: boolean): { statuses: Map<string, AppStatus>; recheck: (id: string) => void } {
  const [statuses, setStatuses] = useState<Map<string, AppStatus>>(new Map());
  const load = useCallback(async (signal: AbortSignal) => {
    try {
      const res = await fetch("/api/status", { cache: "no-store", signal });
      if (!res.ok) return;
      const data = (await res.json()) as StatusResponse;
      if (!signal.aborted && Array.isArray(data?.results)) setStatuses(new Map(data.results.map((r) => [r.id, r])));
    } catch {
      // The next poll tries again.
    }
  }, []);
  const refresh = usePolling(load, STATUS_POLL_MS, { enabled });
  const recheck = useCallback(
    (id: string) => {
      setStatuses((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Map(prev);
        next.delete(id);
        return next;
      });
      // Starting over aborts a poll already on its way, whose answer may
      // be the old check's.
      if (enabled) void refresh();
    },
    [enabled, refresh]
  );
  return { statuses, recheck };
}
