import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase configuration helpers.
 * Never import this module in Client Components so SUPABASE_SERVICE_ROLE_KEY stays server-only.
 */
export function getSupabaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

export function getSupabaseServerKey(): string | null {
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceRole) return serviceRole;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return anonKey || null;
}

export function hasServiceRoleKey(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServerKey());
}

export function getStorageBucket(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || "releases";
}

export function getDefaultReleasePath(platform: "windows" | "macos" | "linux" = "windows"): string {
  if (platform === "macos") {
    return process.env.SUPABASE_MACOS_RELEASE_FILE_PATH?.trim() || "macos/PgLens.dmg";
  }
  if (platform === "linux") {
    return process.env.SUPABASE_LINUX_RELEASE_FILE_PATH?.trim() || "linux/PgLens.AppImage";
  }
  return process.env.SUPABASE_RELEASE_FILE_PATH?.trim() || "windows/PgLens.exe";
}

export function createSupabaseServerClient(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const key = getSupabaseServerKey();
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
