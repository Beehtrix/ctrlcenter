import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { viewerOf } from "@/lib/api-auth";
import { PrefsTooLargeError, PrefsUnreadableError, patchAccountPrefsFrom, readAccountPrefs, replaceAccountPrefs } from "@/lib/account-prefs";
import { ACCOUNT_PREF_KEYS } from "@/lib/account-prefs-keys";

// The signed-in account's own preferences (#637): the look, favorites and
// locale its browsers keep, so they follow it to every device. Each
// account's alone; never for an API token, which reads the status and
// Monitor APIs and nothing personal.
export const dynamic = "force-dynamic";

// No cap on one value here: what's too much, one value or all of them, is
// answered 413 with how much it came to, so the page can say so and keep
// sending the rest (#1023). A 400 read as a failure to try again forever.
const value = z.string();
// Only the known keys, each optional (zod 4's record over an enum would
// want every one).
const keyed = <T extends z.ZodType>(v: T) => z.partialRecord(z.enum(ACCOUNT_PREF_KEYS), v);
// PUT: everything, replacing what was kept. PATCH: some keys, null to
// remove one, and for each, if the browser says, what it was changed from
// (#1024): one the account has changed since isn't made, and comes back in
// `conflicts`.
const replaceSchema = z.object({ values: keyed(value) });
const patchSchema = z.object({ values: keyed(value.nullable()), base: keyed(value.nullable()).optional() });

// The account a request is from: a signed-in session's, never a token's.
const accountOf = (viewer: Awaited<ReturnType<typeof viewerOf>>) => (viewer && !viewer.token ? viewer.account.id : null);

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });
// The file is there but couldn't be read (#654): nothing is written over it,
// and the browser tries again later.
const unreadable = () =>
  NextResponse.json({ error: "Your account's preferences couldn't be read just now; nothing was changed." }, { status: 503 });

export async function GET(request: NextRequest) {
  const id = accountOf(await viewerOf(request));
  if (!id) return unauthorized();
  try {
    return NextResponse.json({ values: (await readAccountPrefs(id)) ?? null }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof PrefsUnreadableError) return unreadable();
    throw e;
  }
}

async function write(request: NextRequest, id: string, replace: boolean) {
  const parsed = (replace ? replaceSchema : patchSchema).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Not a set of preferences" }, { status: 400 });
  try {
    if (replace) {
      const values = await replaceAccountPrefs(id, parsed.data.values as Record<string, string>);
      return NextResponse.json({ ok: true, size: JSON.stringify(values).length });
    }
    const base = "base" in parsed.data ? (parsed.data.base ?? {}) : {};
    const { values, conflicts } = await patchAccountPrefsFrom(id, parsed.data.values, base as Record<string, string | null>);
    return NextResponse.json({ ok: true, size: JSON.stringify(values).length, conflicts });
  } catch (e) {
    if (e instanceof PrefsTooLargeError) return NextResponse.json({ error: e.message }, { status: 413 });
    if (e instanceof PrefsUnreadableError) return unreadable();
    throw e;
  }
}

export async function PUT(request: NextRequest) {
  const id = accountOf(await viewerOf(request));
  if (!id) return unauthorized();
  return write(request, id, true);
}

export async function PATCH(request: NextRequest) {
  const id = accountOf(await viewerOf(request));
  if (!id) return unauthorized();
  return write(request, id, false);
}
