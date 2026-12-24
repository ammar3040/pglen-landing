import { NextResponse, type NextRequest } from "next/server";

import { getAllReleases, getLatestRelease, isValidPlatform } from "@/lib/releases";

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
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const platforms = await getAllReleases();
  return NextResponse.json(
    { ...platforms.windows, platforms },
    {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
