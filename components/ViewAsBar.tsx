import Link from "next/link";
import { buttonClasses } from "@/lib/buttons";
import { ViewAsSearchButton } from "@/components/site-bar/BottomBar";

// View as (#786): in place of the site bar while the admin looks at a
// member's pages, saying whose they are, that nothing here is theirs to
// change, and the way back. Their boards and pages are links that stay in
// View as (#948). It sticks to the top, so it's there however far down the
// page is read (ViewAsFrame's box around the page is what it sticks in). Its
// places wrap onto as many rows as they need, under the name on a tablet or
// a laptop and beside it on a wide screen: one row that scrolled sideways
// hid boards and pages past the edge, out of a mouse's reach, and clipped
// their focus rings (#953's try-out). On a phone it's one row, naming them,
// and their bottom bar's Menu holds the places, as on their own phone.
// `search`: their search, which a larger screen opens from here and a phone
// from their bottom bar (#953). It's in the warning's amber, with a firm
// edge and the name at the body's size: in the page's lavender, in small
// type, it was easy to forget (#958).
export default function ViewAsBar({
  account,
  places,
  search = false,
}: {
  account: { id: string; name: string; enabled: boolean };
  places: { id: string; name: string; href: string; current: boolean }[];
  search?: boolean;
}) {
  const label = account.name || account.id;
  return (
    <div
      role="region"
      aria-label={`Viewing as ${label}`}
      data-view-as
      className="sticky top-0 z-40 border-b-2 border-status-warning-mark bg-[color-mix(in_srgb,var(--background)_84%,var(--status-warning-mark))]"
    >
      <div className="mx-auto grid w-full max-w-8xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 sm:px-10 xl:grid-cols-[minmax(0,auto)_minmax(0,1fr)_auto]">
        <p
          className="min-w-0 truncate text-sm text-ink-90 sm:text-base"
          title={`Viewing as ${label}: read-only, without what they pinned or hid`}
        >
          <strong className="font-semibold">Viewing as {label}</strong>
          {account.name && (
            <span className="text-ink-70">
              {" "}
              (<span className="font-mono">{account.id}</span>)
            </span>
          )}
          <span className="text-ink-70">
            {account.enabled ? " · read-only" : " · disabled, read-only"}
          </span>
        </p>
        {places.length > 1 && (
          <nav
            aria-label={`${label}'s pages`}
            className="col-span-2 row-start-2 -mx-1 hidden min-w-0 flex-wrap gap-1 px-1 pb-1.5 md:flex xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:justify-end xl:py-1.5"
          >
            {places.map((p) => (
              <Link
                key={p.id}
                href={p.href}
                aria-current={p.current ? "page" : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center rounded-[var(--control-radius)] px-3 text-sm whitespace-nowrap ${
                  p.current
                    ? "bg-fg/10 font-semibold text-fg"
                    : "text-ink-70 hover:bg-fg/5 hover:text-fg"
                }`}
              >
                {p.name}
              </Link>
            ))}
          </nav>
        )}
        <div className="col-start-2 row-start-1 flex min-h-14 items-center gap-1 py-1.5 xl:col-start-3">
          {search && <ViewAsSearchButton />}
          <Link
            href={`/admin/people?edit=${encodeURIComponent(account.id)}&section=sees`}
            className={`${buttonClasses("ghost")} inline-flex min-h-11 shrink-0 items-center`}
          >
            Done
          </Link>
        </div>
      </div>
    </div>
  );
}
