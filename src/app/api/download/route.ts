import { NextResponse, type NextRequest } from "next/server";

import {
  isValidPlatform,
  isValidStoragePath,
  isValidUuid,
  resolveReleaseDownload,
} from "@/lib/releases";

export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get("platform") || "windows";
  if (!isValidPlatform(requested)) {
    return NextResponse.json(
      { error: "Invalid platform. Expected windows, macos, or linux.", code: "invalid_platform" },
      { status: 400, headers: HEADERS },
    );
  }

  const id = request.nextUrl.searchParams.get("id");
  if (id && !isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid release id.", code: "invalid_id" },
      { status: 400, headers: HEADERS },
    );
  }

  const file = request.nextUrl.searchParams.get("file");
  if (file && !isValidStoragePath(file)) {
    return NextResponse.json(
      { error: "Invalid release file path.", code: "invalid_file" },
      { status: 400, headers: HEADERS },
    );
  }

  const result = await resolveReleaseDownload({ platform: requested, id, file });

  if (!result.ok) {
    const status =
      result.code === "not_configured" ? 503 : result.code === "release_not_found" ? 404 : 502;
    return NextResponse.json(
      { error: result.message, code: result.code },
      { status, headers: HEADERS },
    );
  }

  return NextResponse.redirect(result.url, {
    status: 302,
    headers: HEADERS,
  });
}
