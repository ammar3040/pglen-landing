import { NextResponse } from "next/server";

import { getLatestRelease } from "@/lib/releases";

export const dynamic = "force-dynamic";

export async function GET() {
  const release = await getLatestRelease();
  return NextResponse.json(release, {
    headers: {
      "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
