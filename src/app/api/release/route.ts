import { NextResponse, type NextRequest } from "next/server";

import { getLatestRelease, getReleaseCatalog, isValidPlatform } from "@/lib/releases";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get("platform");
  if (requested) {
    if (!isValidPlatform(requested)) {
      return NextResponse.json(
        { error: "Invalid platform. Expected windows, macos, or linux." },
        { status: 400 },
      );
    }
    const release = await getLatestRelease(requested);
    return NextResponse.json(release, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const catalog = await getReleaseCatalog();
  return NextResponse.json(
    {
      ...catalog.platforms.windows,
      platforms: catalog.platforms,
      history: catalog.history,
      latestVersion: catalog.latestVersion,
      checkedAt: catalog.checkedAt,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
