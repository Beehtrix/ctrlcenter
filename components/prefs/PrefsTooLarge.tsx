"use client";

import { buttonClasses } from "@/lib/buttons";

// Said when a change is more than an account keeps (#654): it stays in the
// browser it was made in.
// It floats over the page's foot: the card's own `position: relative`
// beat `fixed` on one element, and put it after the whole page (#1023).
export function PrefsTooLarge({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div role="status" className="fixed bottom-20 left-1/2 z-40 w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 sm:bottom-6">
      <div className="glass-card flex items-start gap-3 p-4 text-sm [--surface-lift:0px]">
        <p className="flex-1 text-ink-80">{message}</p>
        <button type="button" onClick={onDismiss} className={`${buttonClasses("plain", "sm")} min-h-11 min-w-11 sm:min-h-0 sm:min-w-0`}>
          OK
        </button>
      </div>
    </div>
  );
}
