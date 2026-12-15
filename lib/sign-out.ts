// Signing out, from any of the three places that offer it (the portal, the
// corner menu, the account page): the session ends on the server, then a
// full page load as a visitor — or, when the session came from a provider
// set to sign out there too (#504), on to the provider's sign-out page,
// which brings the browser back here.
import { flushAccountPrefs, leavePage } from "./account-prefs-client";

// When this browser last signed out (#1109). A page kept in the browser's
// back/forward cache shows whoever was signed in when it was left: My
// account with their name, settings and sessions. One brought back by Back
// after a sign-out is hidden and loads again at once, so it shows the
// browser as it is now: any page from before the sign-out, in any tab, not
// only the one that signed out. Pages compare the mark's value, as it was
// when they started, rather than a time: a page's own clock and the wall
// clock can drift apart.
const SIGNED_OUT_KEY = "ctrlcenter:signed-out-at";

function signedOutMark(): string | null {
  try {
    return window.localStorage.getItem(SIGNED_OUT_KEY);
  } catch {
    return null;
  }
}

// Once a session of this browser's has ended on the server: by Sign out, or
// by ending the current session in a list of them.
export function noteSignedOut(): void {
  try {
    window.localStorage.setItem(SIGNED_OUT_KEY, String(Date.now()));
  } catch {
    // No storage: the page that signed out still loads again on Back.
  }
}

// Hidden first: until the new load paints, which a slow server can take a
// while over, or if it's cancelled (Stop, or a "Reload site?" answered
// Cancel), the page doesn't show what it held.
function reloadHidden(): void {
  document.documentElement.style.visibility = "hidden";
  window.location.reload();
}

// For every page, from its first render: brought back from the cache after
// a sign-out, it loads again. Returns the stop.
export function reloadWhenShownAfterSignOut(): () => void {
  const seen = signedOutMark();
  const onShow = (e: PageTransitionEvent) => {
    if (e.persisted && signedOutMark() !== seen) reloadHidden();
  };
  window.addEventListener("pageshow", onShow);
  return () => window.removeEventListener("pageshow", onShow);
}

export async function signOut(): Promise<void> {
  let next = "/";
  // The page goes once signed out: until then it doesn't load again on its
  // own, which would cut the sign-out short. Brought back by Back from the
  // browser's cache, as it was, it lets go and loads again at once, so it
  // doesn't show the account that was signed out of (#1109).
  const stay = leavePage();
  const back = (e: PageTransitionEvent) => {
    if (!e.persisted) return;
    window.removeEventListener("pageshow", back);
    stay();
    reloadHidden();
  };
  window.addEventListener("pageshow", back);
  // A change still to reach the account (#637) goes first, while the
  // session that may send it still exists.
  await flushAccountPrefs();
  try {
    const res = await fetch("/api/logout", { method: "POST" });
    const body = (await res.json().catch(() => null)) as { redirect?: unknown } | null;
    if (typeof body?.redirect === "string" && /^https?:\/\//i.test(body.redirect)) next = body.redirect;
  } catch {
    // Signed out or not, the page reloads as whatever it now is.
  }
  // Marked once the session has ended, so a page that loaded while it was
  // ending, still signed in, counts as from before.
  noteSignedOut();
  // A full load on purpose: it drops the client state and router cache a
  // soft navigation would keep alive after sign-out.
  window.location.href = next;
  // Kept from leaving (an editor's "Leave site?" answered Stay), the page
  // stays, and loads again on its own as any page does. A page that goes
  // never gets here, unless its sign-out was slow to go, as a provider's
  // can be: so this leaves the Back listener in place, and a page brought
  // back later still loads again.
  setTimeout(stay, 10_000);
}
