"use client";

import { useEffect } from "react";
import { isAccountPrefKey } from "@/lib/account-prefs-keys";

// How long after it loads a tab takes no notice of other tabs: their writes
// then are most likely this load's own settling (the account's copy brought
// over), not a change someone made.
const SETTLING_MS = 2000;

// One function for every render, so the listener isn't set up again (and
// its settling time restarted) each time the page renders.
const reloadPage = () => window.location.reload();

// Another tab of this browser changed a setting (#1045). The storage is
// shared, but each tab's state is its own, read when it loaded, so this one
// went on showing the old density, theme or favorites under a save line
// saying all was saved. A tab out of sight, or in a window not in use, loads
// again at once, so it's right when it's next seen; the one in use loads
// again once it's left, never under someone's hands. A tab where something
// has been typed since it loaded isn't loaded again at all: a half-typed
// password or a pasted list would go with it.
export function useOtherTabs(reload: () => void = reloadPage): void {
  useEffect(() => {
    const since = Date.now();
    let stale = false;
    let typed = false;
    const onInput = () => {
      typed = true;
    };
    const maybeReload = () => {
      if (!typed) reload();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.storageArea !== window.localStorage) return;
      // A key of null: the whole storage was cleared.
      if (e.key !== null && !isAccountPrefKey(e.key)) return;
      if (Date.now() - since < SETTLING_MS) return;
      if (document.hidden || !document.hasFocus()) maybeReload();
      else stale = true;
    };
    const onHide = () => {
      if (stale && document.hidden) maybeReload();
    };
    document.addEventListener("input", onInput, true);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("input", onInput, true);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [reload]);
}
