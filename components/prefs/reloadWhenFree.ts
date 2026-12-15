// The one way a page signed in to an account loads again on its own, to show
// what the account holds (#1057): when a look at the account finds a change
// from another device, and when a send's answer says the account kept a
// change of its own over one made here (#1024) or merged them (#1056). A
// load under someone's hands loses what they're doing: the try-out saw one
// over an open "Reset all settings?", over half a search, and mid-word in
// Display name. So it waits until nobody's using the page: out of sight, or
// nothing pressed, typed or scrolled for a minute; and never while text
// typed is still to be kept, or a modal dialog is open, or the page is
// about to go or load again by itself (sign-out, a switch under On this
// browser), which a load would cut short.
import { pageIsLeaving } from "@/lib/account-prefs-client";

const IDLE_MS = 60_000;
// Typing, pressing and scrolling with a wheel, a trackpad or a finger, which
// presses nothing.
const ACTIVITY = ["pointerdown", "keydown", "wheel", "touchmove", "scroll"] as const;

export type FreeReload = {
  // Load again once the page is free: at once if it is.
  request: () => void;
  // Whether a load is waiting for the page to be free.
  waiting: () => boolean;
  // Whether something typed here is a draft a load would lose, whatever
  // the keyboard's doing: for a load someone asks for, to ask them first.
  drafts: () => boolean;
  stop: () => void;
};

// Watches the page from now on for someone using it: call when the page
// starts syncing, so what was typed before a load is asked for is known.
// `onWaiting` hears when a load starts or stops waiting for the page to be
// free, so the page can offer to show the account's copy at once.
export function watchForUse(onWaiting: (waiting: boolean) => void = () => {}): FreeReload {
  let waiting = false;
  const wait = (now: boolean) => {
    if (waiting === now) return;
    waiting = now;
    onWaiting(now);
  };
  let lastPress = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // What a load would lose: text typed into a field that still holds it (a
  // search cleared, or a sheet closed, holds nothing), or a dialog open. It
  // holds the load unless what's typed there is kept as it's typed, which
  // the field, or a section it's in, says with data-text-kept="true" (the
  // nearest mark counts, so an editor inside a kept section can say "false"
  // while it holds a draft); even then, while it has the keyboard, and for
  // a minute after its last input. A field of a form that's submitted, or a
  // search, or one marked data-text-draft="true", is never kept, wherever
  // it is; a list box's field only if it says so itself (My account's city,
  // once picked). Fields that save as they change held My account's loads
  // for good after one edit, as its sections all stay in the page; one that
  // saves only on a button (a file pasted to import, a new item, a theme's
  // name) must hold it, or its draft goes.
  const typedIn = new Map<HTMLElement, number>();
  const holdsText = (el: HTMLElement) =>
    el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value !== "" : (el.textContent ?? "") !== "";
  const kept = (el: HTMLElement) => {
    const role = el.getAttribute("role");
    if (
      el.closest("form") !== null ||
      el.closest('[data-text-draft="true"]') !== null ||
      (el instanceof HTMLInputElement && el.type === "search") ||
      role === "searchbox"
    ) {
      return false;
    }
    if (role === "combobox") return el.getAttribute("data-text-kept") === "true";
    return el.closest("[data-text-kept]")?.getAttribute("data-text-kept") === "true";
  };
  const holds = (el: HTMLElement, at: number) =>
    el.isConnected && holdsText(el) && (el === document.activeElement || Date.now() - at < IDLE_MS || !kept(el));
  const busy = () => {
    for (const [el, at] of typedIn) if (!holds(el, at)) typedIn.delete(el);
    return typedIn.size > 0 || document.querySelector('dialog[open], [aria-modal="true"]') !== null || pageIsLeaving();
  };
  const request = () => {
    const since = Date.now() - lastPress;
    clearTimeout(timer);
    if (!busy() && (document.hidden || since >= IDLE_MS)) {
      wait(false);
      window.location.reload();
      return;
    }
    wait(true);
    timer = setTimeout(request, Math.max(IDLE_MS - since, 1000));
  };
  const onPress = () => {
    lastPress = Date.now();
  };
  // Typed text, not a switch or a choice, which saves as it's made.
  const onInput = (e: Event) => {
    const el = e.target;
    if (el instanceof HTMLTextAreaElement || (el instanceof HTMLElement && el.isContentEditable)) typedIn.set(el, Date.now());
    else if (el instanceof HTMLInputElement && !/^(checkbox|radio|range|color|file|button|submit|reset)$/.test(el.type)) typedIn.set(el, Date.now());
  };
  const onVisibility = () => {
    if (!document.hidden) return;
    if (waiting) request();
    // Coming back, nothing has been pressed yet.
    lastPress = 0;
  };
  for (const type of ACTIVITY) document.addEventListener(type, onPress, { capture: true, passive: true });
  document.addEventListener("input", onInput, true);
  document.addEventListener("visibilitychange", onVisibility);
  return {
    request,
    waiting: () => waiting,
    drafts: () => [...typedIn.keys()].some((el) => el.isConnected && holdsText(el) && !kept(el)),
    stop: () => {
      clearTimeout(timer);
      for (const type of ACTIVITY) document.removeEventListener(type, onPress, true);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
