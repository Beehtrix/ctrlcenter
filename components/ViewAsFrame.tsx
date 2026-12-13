import type { ReactNode } from "react";
import type { PublicConfig } from "@/lib/api-auth";
import { navPages } from "@/lib/nav";
import { groupName } from "@/lib/groups";
import { boardApps } from "@/lib/schema";
import { viewAsHref } from "@/lib/what-they-see";
import { NoPrefsOfTheirs } from "@/components/PrefsProvider";
import { ViewAsAccount } from "@/components/SiteHref";
import ViewAsBar from "@/components/ViewAsBar";
import BottomBar from "@/components/site-bar/BottomBar";
import type { MenuPlace } from "@/components/site-bar/SiteBarClient";

// View as (#786): a member's page, read as them, framed as the admin's
// look at it. Their boards and pages in the bar, each at View as's address
// (#948), and the links on the page kept there too; neither person's own
// choices on it. `current` is the site's address of the page on show.
export default function ViewAsFrame({ pub, current, children }: { pub: PublicConfig; current: string; children: ReactNode }) {
  const { config, viewer } = pub;
  const account = viewer!.account;
  // Their start board and My board are theirs alone: the site's first is home.
  const nav = navPages(config, viewer);
  const boardPlaces = nav.boards.map((b) => ({ id: b.id, name: b.name, path: b.href, icon: b.icon }));
  const pagePlaces = [
    ...(nav.status ? [{ id: "status" as const, name: "Status", path: "/status" }] : []),
    ...(nav.weather ? [{ id: "weather" as const, name: "Weather", path: "/weather" }] : []),
    ...(nav.calendar ? [{ id: "calendar" as const, name: "Calendar", path: "/calendar" }] : []),
  ];
  const places = [...boardPlaces, ...pagePlaces];
  // A status page for one app is under Status.
  const isCurrent = (path: string) => path === current || (path === "/status" && current.startsWith("/status/"));
  // Their bottom bar and search (#953), at View as's addresses: what a
  // phone shows them, and what their search would offer.
  const boards: MenuPlace[] = boardPlaces.map((b) => ({
    id: b.id,
    name: b.name,
    href: viewAsHref(account.id, b.path),
    ...(b.icon ? { icon: b.icon } : {}),
    glyph: "board",
    current: isCurrent(b.path),
  }));
  const sitePages: MenuPlace[] = pagePlaces.map((p) => ({
    id: p.id,
    name: p.name,
    href: viewAsHref(account.id, p.path),
    glyph: p.id,
    current: isCurrent(p.path),
  }));
  const { settings } = config;
  return (
    <NoPrefsOfTheirs name={account.name}>
      <ViewAsAccount account={account.id}>
        {/* The page's own box, as tall as all of it, for the bar to stick in:
            the body, which a page can outgrow, lets it go part way down. */}
        <div>
          <ViewAsBar
            account={{ id: account.id, name: account.name, enabled: account.enabled }}
            places={places.map((p) => ({
              id: p.id,
              name: p.name,
              href: viewAsHref(account.id, p.path),
              current: isCurrent(p.path),
            }))}
            search={settings.search.field}
          />
          {children}
          <BottomBar
            viewAs={account.name || account.id}
            props={{
              index: {
                apps: boardApps(config.apps).map((a) => ({ id: a.id, name: a.name, subtitle: a.subtitle, url: a.url, icon: a.icon, tags: a.tags })),
                bookmarks: config.bookmarks.map((b) => ({ id: b.id, name: b.name, url: b.url, icon: b.icon, group: groupName(config.groups, b.group) })),
                boards: boards.map(({ id, name, href, icon }) => ({ id, name, href, icon })),
                pages: sitePages.map(({ id, name, href }) => ({ id, name, href })),
                search: { engine: settings.search.engine, customUrl: settings.search.customUrl, bangs: settings.search.bangs },
              },
              searchField: settings.search.field,
              backdrop: settings.siteBar.backdrop,
              boards,
              pages: sitePages,
              you: null,
              admin: false,
              onBoard: false,
              here: viewAsHref(account.id, current),
              current: null,
            }}
          />
        </div>
      </ViewAsAccount>
    </NoPrefsOfTheirs>
  );
}

// An address under View as that isn't one of theirs (#786's try-out): a
// board they can't open, or no page at all. Said in the frame, with their
// pages and Done, rather than a bare Not found with no way back.
export function NotTheirs({ pub, current }: { pub: PublicConfig; current: string }) {
  const label = pub.viewer!.account.name || pub.viewer!.account.id;
  return (
    <ViewAsFrame pub={pub} current={current}>
      <main id="main-content" tabIndex={-1} className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-6">
        <div role="status" className="glass-card flex w-full max-w-sm flex-col gap-3 p-8">
          <h1 className="text-2xl font-bold">Not one of theirs</h1>
          <p className="text-sm text-ink-80">
            {label} can&apos;t open this page: for them, it isn&apos;t there. Their boards and pages are in the bar above.
          </p>
        </div>
      </main>
    </ViewAsFrame>
  );
}
