import {
  createSupabaseServerClient,
  getDefaultReleasePath,
  getStorageBucket,
  hasServiceRoleKey,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export type ReleasePlatform = "windows" | "macos" | "linux";

export const RELEASE_PLATFORMS: readonly ReleasePlatform[] = ["windows", "macos", "linux"];

export const DEFAULT_PLATFORM_FILES: Record<ReleasePlatform, string> = {
  windows: "PgLens.exe",
  macos: "PgLens.dmg",
  linux: "PgLens.AppImage",
};

export interface PublicReleaseInfo {
  configured: boolean;
  available: boolean;
  source: "database" | "storage" | "none";
  version: string | null;
  fileName: string;
  fileSizeBytes: number | null;
  sha256: string | null;
  releaseNotes: string | null;
  downloadUrl: string | null;
  downloadCount: number | null;
  updatedAt: string | null;
}

export type PlatformReleaseMap = Record<ReleasePlatform, PublicReleaseInfo>;

interface ResolvedRelease extends PublicReleaseInfo {
  id: string | null;
  filePath: string | null;
}

interface AppReleaseRow {
  id: string;
  platform: string;
  version: string | null;
  file_path: string;
  file_name: string | null;
  file_size_bytes: number | null;
  sha256: string | null;
  release_notes: string | null;
  download_count: number | null;
  created_at: string | null;
}

export function isValidPlatform(raw: string | null | undefined): raw is ReleasePlatform {
  return raw === "windows" || raw === "macos" || raw === "linux";
}

export function getDownloadHref(platform: ReleasePlatform): string {
  return platform === "windows" ? "/api/download" : `/api/download?platform=${platform}`;
}

export function isValidStoragePath(rawPath: string): boolean {
  if (!rawPath || rawPath.startsWith("/") || rawPath.includes("\\")) return false;
  if (/[\u0000-\u001f\u007f]/.test(rawPath)) return false;
  const segments = rawPath.split("/");
  return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}

function getFileNameFromPath(filePath: string, fallback: string): string {
  const parts = filePath.split("/");
  return parts[parts.length - 1] || fallback;
}

export function formatBytes(bytes: number | null): string | null {
  if (bytes === null || !Number.isFinite(bytes) || bytes <= 0) return null;
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const precision = value >= 10 || unitIndex === 0 ? 0 : 1;
  return `${value.toFixed(precision)} ${units[unitIndex]}`;
}

function unavailableRelease(
  configured: boolean,
  platform: ReleasePlatform = "windows",
  fileName?: string,
): ResolvedRelease {
  return {
    configured,
    available: false,
    source: "none",
    id: null,
    filePath: null,
    version: null,
    fileName: fileName || DEFAULT_PLATFORM_FILES[platform],
    fileSizeBytes: null,
    sha256: null,
    releaseNotes: null,
    downloadUrl: null,
    downloadCount: null,
    updatedAt: null,
  };
}

function toPublicRelease(resolved: ResolvedRelease): PublicReleaseInfo {
  return {
    configured: resolved.configured,
    available: resolved.available,
    source: resolved.source,
    version: resolved.version,
    fileName: resolved.fileName,
    fileSizeBytes: resolved.fileSizeBytes,
    sha256: resolved.sha256,
    releaseNotes: resolved.releaseNotes,
    downloadUrl: resolved.downloadUrl,
    downloadCount: resolved.downloadCount,
    updatedAt: resolved.updatedAt,
  };
}

function rowToResolved(row: AppReleaseRow, platform: ReleasePlatform): ResolvedRelease {
  return {
    configured: true,
    available: true,
    source: "database",
    id: row.id,
    filePath: row.file_path,
    version: row.version,
    fileName: row.file_name || getFileNameFromPath(row.file_path, DEFAULT_PLATFORM_FILES[platform]),
    fileSizeBytes: typeof row.file_size_bytes === "number" ? row.file_size_bytes : null,
    sha256: row.sha256,
    releaseNotes: row.release_notes,
    downloadUrl: getDownloadHref(platform),
    downloadCount: typeof row.download_count === "number" ? row.download_count : null,
    updatedAt: row.created_at,
  };
}

async function resolveStorageFallback(platform: ReleasePlatform): Promise<ResolvedRelease> {
  const defaultPath = getDefaultReleasePath(platform);
  const fallbackName = isValidStoragePath(defaultPath)
    ? getFileNameFromPath(defaultPath, DEFAULT_PLATFORM_FILES[platform])
    : DEFAULT_PLATFORM_FILES[platform];

  const supabase = createSupabaseServerClient();
  if (!supabase || !isValidStoragePath(defaultPath)) {
    return unavailableRelease(Boolean(supabase), platform, fallbackName);
  }

  const bucket = getStorageBucket();
  const lastSlash = defaultPath.lastIndexOf("/");
  const folder = lastSlash >= 0 ? defaultPath.slice(0, lastSlash) : "";
  const fileName = getFileNameFromPath(defaultPath, DEFAULT_PLATFORM_FILES[platform]);

  try {
    const { data: items, error: listError } = await supabase.storage
      .from(bucket)
      .list(folder, { limit: 100, search: fileName });

    if (!listError && Array.isArray(items)) {
      const match = items.find((item) => item.name === fileName);
      if (match) {
        const metadata = match.metadata as { size?: unknown } | null | undefined;
        const size = typeof metadata?.size === "number" ? metadata.size : null;
        return {
          configured: true,
          available: true,
          source: "storage",
          id: null,
          filePath: defaultPath,
          version: null,
          fileName,
          fileSizeBytes: size,
          sha256: null,
          releaseNotes: null,
          downloadUrl: getDownloadHref(platform),
          downloadCount: null,
          updatedAt: match.updated_at ?? match.created_at ?? null,
        };
      }
    }

    // If list() is restricted by Storage RLS on a public bucket, verify with a HEAD check.
    if (!hasServiceRoleKey()) {
      const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(defaultPath);
      if (publicData?.publicUrl) {
        const head = await fetch(publicData.publicUrl, {
          method: "HEAD",
          signal: AbortSignal.timeout(3000),
          cache: "no-store",
        });
        if (head.ok) {
          const contentLength = head.headers.get("content-length");
          const parsedSize = contentLength ? Number.parseInt(contentLength, 10) : NaN;
          return {
            configured: true,
            available: true,
            source: "storage",
            id: null,
            filePath: defaultPath,
            version: null,
            fileName,
            fileSizeBytes: Number.isFinite(parsedSize) && parsedSize > 0 ? parsedSize : null,
            sha256: null,
            releaseNotes: null,
            downloadUrl: getDownloadHref(platform),
            downloadCount: null,
            updatedAt: head.headers.get("last-modified"),
          };
        }
      }
    }
  } catch {
    // Storage not ready or unreachable; return unavailable gracefully.
  }

  return unavailableRelease(true, platform, fileName);
}

async function resolveLatestReleaseInternal(
  platform: ReleasePlatform = "windows",
): Promise<ResolvedRelease> {
  const defaultPath = getDefaultReleasePath(platform);
  const fallbackName = isValidStoragePath(defaultPath)
    ? getFileNameFromPath(defaultPath, DEFAULT_PLATFORM_FILES[platform])
    : DEFAULT_PLATFORM_FILES[platform];

  if (!isSupabaseConfigured()) {
    return unavailableRelease(false, platform, fallbackName);
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return unavailableRelease(false, platform, fallbackName);
  }

  // 1) Prefer the metadata table (`public.app_releases`) when present and populated.
  try {
    const { data, error } = await supabase
      .from("app_releases")
      .select(
        "id, platform, version, file_path, file_name, file_size_bytes, sha256, release_notes, download_count, created_at",
      )
      .eq("platform", platform)
      .eq("is_latest", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<AppReleaseRow>();

    if (!error && data && isValidStoragePath(data.file_path)) {
      return rowToResolved(data, platform);
    }
  } catch {
    // Table may not exist yet; fall through to direct Storage lookup.
  }

  // 2) Fallback: check Supabase Storage directly for this platform's default path.
  return resolveStorageFallback(platform);
}

export async function getLatestRelease(
  platform: ReleasePlatform = "windows",
): Promise<PublicReleaseInfo> {
  const resolved = await resolveLatestReleaseInternal(platform);
  return toPublicRelease(resolved);
}

export async function getAllReleases(): Promise<PlatformReleaseMap> {
  if (!isSupabaseConfigured()) {
    return {
      windows: toPublicRelease(unavailableRelease(false, "windows")),
      macos: toPublicRelease(unavailableRelease(false, "macos")),
      linux: toPublicRelease(unavailableRelease(false, "linux")),
    };
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      windows: toPublicRelease(unavailableRelease(false, "windows")),
      macos: toPublicRelease(unavailableRelease(false, "macos")),
      linux: toPublicRelease(unavailableRelease(false, "linux")),
    };
  }

  const resolved: Partial<Record<ReleasePlatform, ResolvedRelease>> = {};

  try {
    const { data, error } = await supabase
      .from("app_releases")
      .select(
        "id, platform, version, file_path, file_name, file_size_bytes, sha256, release_notes, download_count, created_at",
      )
      .eq("is_latest", true)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      for (const row of data as AppReleaseRow[]) {
        if (
          isValidPlatform(row.platform) &&
          !resolved[row.platform] &&
          isValidStoragePath(row.file_path)
        ) {
          resolved[row.platform] = rowToResolved(row, row.platform);
        }
      }
    }
  } catch {
    // Table may not exist yet; fall through to direct Storage lookup for each platform.
  }

  const missing = RELEASE_PLATFORMS.filter((platform) => !resolved[platform]);
  await Promise.all(
    missing.map(async (platform) => {
      resolved[platform] = await resolveStorageFallback(platform);
    }),
  );

  return {
    windows: toPublicRelease(resolved.windows ?? unavailableRelease(true, "windows")),
    macos: toPublicRelease(resolved.macos ?? unavailableRelease(true, "macos")),
    linux: toPublicRelease(resolved.linux ?? unavailableRelease(true, "linux")),
  };
}

export type DownloadResolution =
  | { ok: true; url: string; fileName: string; version: string | null }
  | {
      ok: false;
      code: "not_configured" | "release_not_found" | "storage_error";
      message: string;
    };

export async function resolveReleaseDownload(
  platform: ReleasePlatform = "windows",
): Promise<DownloadResolution> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      code: "not_configured",
      message:
        "Supabase storage is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY for a public bucket).",
    };
  }

  const release = await resolveLatestReleaseInternal(platform);
  if (!release.available || !release.filePath) {
    return {
      ok: false,
      code: "release_not_found",
      message: `No ${platform} release is currently available in Supabase Storage. Upload ${DEFAULT_PLATFORM_FILES[platform]} to your configured bucket.`,
    };
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      code: "not_configured",
      message: "Supabase client could not be initialized.",
    };
  }

  const bucket = getStorageBucket();

  if (release.source === "database" && release.id && hasServiceRoleKey()) {
    try {
      await supabase.rpc("increment_download_count", { release_id: release.id });
    } catch {
      // Counter is best-effort and must never block downloads.
    }
  }

  if (hasServiceRoleKey()) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(release.filePath, 60, { download: release.fileName });

    if (error || !data?.signedUrl) {
      return {
        ok: false,
        code: "storage_error",
        message: "Failed to create a signed download URL from Supabase Storage.",
      };
    }

    return {
      ok: true,
      url: data.signedUrl,
      fileName: release.fileName,
      version: release.version,
    };
  }

  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(release.filePath, { download: release.fileName });

  if (!data?.publicUrl) {
    return {
      ok: false,
      code: "storage_error",
      message: "Failed to resolve the public download URL from Supabase Storage.",
    };
  }

  return {
    ok: true,
    url: data.publicUrl,
    fileName: release.fileName,
    version: release.version,
  };
}
