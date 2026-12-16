import { NextRequest, NextResponse } from "next/server";
import { viewerOf } from "@/lib/api-auth";
import { mayRunActions } from "@/lib/accounts";
import { readConfigInternal } from "@/lib/config";
import { requestActions } from "@/lib/palette";
import { ServiceError } from "@/lib/services/http";
import { log, errorReason } from "@/lib/log";

// "request <title>" in the command palette (#546): what Seerr finds that can
// still be asked for, as actions. The admin's alone, like the rest of
// /api/monitor.
export async function GET(request: NextRequest) {
  const config = await readConfigInternal();
  const viewer = await viewerOf(request, config.auth);
  if (!viewer?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const actionsAllowed = mayRunActions(viewer.account, viewer.session);
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  try {
    return NextResponse.json({ actions: await requestActions({ ...config, actionsAllowed }, q) });
  } catch (e) {
    if (!(e instanceof ServiceError)) log.warn("seerr search error", { reason: errorReason(e) });
    return NextResponse.json({ actions: [], error: e instanceof ServiceError ? e.message : "Couldn't search Seerr" }, { status: 502 });
  }
}
