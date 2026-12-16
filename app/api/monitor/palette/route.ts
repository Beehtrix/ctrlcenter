import { NextRequest, NextResponse } from "next/server";
import { viewerOf } from "@/lib/api-auth";
import { mayRunActions } from "@/lib/accounts";
import { readConfigInternal } from "@/lib/config";
import { paletteActions } from "@/lib/palette";

// The actions the command palette offers (#546): what the integrations with
// actions on hold right now. Admin-only twice over, like the rest of
// /api/monitor: the proxy gates the prefix, and the route checks again.
export async function GET(request: NextRequest) {
  const config = await readConfigInternal();
  const viewer = await viewerOf(request, config.auth);
  if (!viewer?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    actions: await paletteActions({ ...config, actionsAllowed: mayRunActions(viewer.account, viewer.session) }),
  });
}
