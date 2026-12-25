import { NextResponse, type NextRequest } from "next/server";

import {
  createSupabaseServerClient,
  hasServiceRoleKey,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;
const ALLOWED_CATEGORIES = new Set(["improvement", "customization", "feature", "bug"]);
const ALLOWED_PLATFORMS = new Set(["windows", "macos", "linux"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

const HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

function getClientIp(request: NextRequest): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now >= entry.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return true;
  }
  entry.count += 1;
  return false;
}

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { error: "Expected JSON request body.", code: "invalid_content_type" },
      { status: 415, headers: HEADERS },
    );
  }

  const contentLength = Number.parseInt(request.headers.get("content-length") || "0", 10);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Suggestion payload is too large.", code: "payload_too_large" },
      { status: 413, headers: HEADERS },
    );
  }

  const ip = getClientIp(request);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      {
        error: "Too many suggestions submitted recently. Please wait a few minutes and try again.",
        code: "rate_limited",
      },
      { status: 429, headers: HEADERS },
    );
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Could not read request body.", code: "bad_request" },
      { status: 400, headers: HEADERS },
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Suggestion payload is too large.", code: "payload_too_large" },
      { status: 413, headers: HEADERS },
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Expected object");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body.", code: "invalid_json" },
      { status: 400, headers: HEADERS },
    );
  }

  // Silent honeypot for spam bots.
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true, id: "accepted" }, { status: 201, headers: HEADERS });
  }

  const category = typeof body.category === "string" ? body.category.trim().toLowerCase() : "";
  if (!ALLOWED_CATEGORIES.has(category)) {
    return NextResponse.json(
      { error: "Choose a valid category (improvement, customization, feature, or bug).", code: "invalid_category" },
      { status: 400, headers: HEADERS },
    );
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < 10 || message.length > 2000) {
    return NextResponse.json(
      { error: "Please write between 10 and 2,000 characters.", code: "invalid_message" },
      { status: 400, headers: HEADERS },
    );
  }

  const nameRaw = typeof body.name === "string" ? body.name.trim() : "";
  if (nameRaw.length > 80) {
    return NextResponse.json(
      { error: "Name must be 80 characters or fewer.", code: "invalid_name" },
      { status: 400, headers: HEADERS },
    );
  }

  const emailRaw = typeof body.email === "string" ? body.email.trim() : "";
  if (emailRaw.length > 0 && (emailRaw.length > 160 || !EMAIL_RE.test(emailRaw))) {
    return NextResponse.json(
      { error: "Please enter a valid email address or leave it blank.", code: "invalid_email" },
      { status: 400, headers: HEADERS },
    );
  }

  const platformRaw = typeof body.platform === "string" ? body.platform.trim().toLowerCase() : "";
  const platform = platformRaw && ALLOWED_PLATFORMS.has(platformRaw) ? platformRaw : null;

  const versionRaw = typeof body.appVersion === "string" ? body.appVersion.trim().slice(0, 32) : "";

  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json(
      {
        error:
          "Suggestion storage is not connected yet. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server, or open an issue on GitHub.",
        code: "not_configured",
      },
      { status: 503, headers: HEADERS },
    );
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase client could not be initialized.", code: "not_configured" },
      { status: 503, headers: HEADERS },
    );
  }

  const { data, error } = await supabase
    .from("suggestions")
    .insert({
      category,
      message,
      name: nameRaw || null,
      email: emailRaw || null,
      platform,
      app_version: versionRaw || null,
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    return NextResponse.json(
      {
        error: "Could not save your suggestion right now. Please try again shortly or use GitHub Issues.",
        code: "storage_error",
      },
      { status: 502, headers: HEADERS },
    );
  }

  return NextResponse.json({ ok: true, id: data.id }, { status: 201, headers: HEADERS });
}
