import { NextResponse, type NextRequest } from "next/server";

import { isValidPlatform, resolveReleaseDownload } from "@/lib/releases";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get("platform") || "windows";
  if (!isValidPlatform(requested)) {
    return NextResponse.json(
      { error: "Invalid platform. Expected windows, macos, or linux.", code: "invalid_platform" },
      {
        status: 400,
        headers: {
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  }

  const result = await resolveReleaseDownload(requested);

  if (!result.ok) {
    const status =
      result.code === "not_configured" ? 503 : result.code === "release_not_found" ? 404 : 502;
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
