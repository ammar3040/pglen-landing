import { NextResponse } from "next/server";

import { resolveReleaseDownload } from "@/lib/releases";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await resolveReleaseDownload();

  if (!result.ok) {
    const status = result.code === "not_configured" ? 503 : result.code === "release_not_found" ? 404 : 502;
    return NextResponse.json(
      { error: result.message, code: result.code },
      {
        status,
        headers: {
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  }

  return NextResponse.redirect(result.url, {
    status: 302,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
