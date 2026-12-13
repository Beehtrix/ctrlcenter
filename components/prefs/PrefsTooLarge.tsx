"use client";

import { buttonClasses } from "@/lib/buttons";

// Said when a change is more than an account keeps (#654): it stays in the
// browser it was made in.
export function PrefsTooLarge({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div
      role="status"
      className="glass-card fixed bottom-20 left-1/2 z-40 flex w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 items-start gap-3 p-4 text-sm hover:transform-none"
    >
      <p className="flex-1 text-ink-80">{message}</p>
      <button type="button" onClick={onDismiss} className={buttonClasses("plain", "sm")}>
        OK
      </button>
    </div>
  );
}
