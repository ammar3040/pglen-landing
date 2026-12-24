import {
  createSupabaseServerClient,
  getDefaultReleasePath,
  getStorageBucket,
  hasServiceRoleKey,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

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

interface ResolvedRelease extends PublicReleaseInfo {
  id: string | null;
  filePath: string | null;
}

interface AppReleaseRow {
  id: string;
  version: string | null;
  file_path: string;
  file_name: string | null;
  file_size_bytes: number | null;
  sha256: string | null;
  release_notes: string | null;
  download_count: number | null;
  created_at: string | null;
}

export function isValidStoragePath(rawPath: string): boolean {
  if (!rawPath || rawPath.startsWith("/") || rawPath.includes("\\")) return false;
  if (/[\u0000-\u001f\u007f]/.test(rawPath)) return false;
  const segments = rawPath.split("/");
  return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}

function getFileNameFromPath(filePath: string): string {
  const parts = filePath.split("/");
  return parts[parts.length - 1] || "PgLens.exe";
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

function unavailableRelease(configured: boolean, fileName = "PgLens.exe"): ResolvedRelease {
  return {
    configured,
    available: false,
    source: "none",
    id: null,
    filePath: null,
    version: null,
    fileName,
    fileSizeBytes: null,
    sha256: null,
    releaseNotes: null,
    downloadUrl: null,
    downloadCount: null,
    updatedAt: null,
  };
}

async function resolveLatestReleaseInternal(): Promise<ResolvedRelease> {
  const defaultPath = getDefaultReleasePath();
  const fallbackName = isValidStoragePath(defaultPath)
    ? getFileNameFromPath(defaultPath)
    : "PgLens.exe";

  if (!isSupabaseConfigured()) {
    return unavailableRelease(false, fallbackName);
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return unavailableRelease(false, fallbackName);
  }

  const bucket = getStorageBucket();

  // 1) Prefer the metadata table (`public.app_releases`) when present and populated.
  try {
    const { data, error } = await supabase
      .from("app_releases")
      .select(
        "id, version, file_path, file_name, file_size_bytes, sha256, release_notes, download_count, created_at",
      )
      .eq("platform", "windows")
      .eq("is_latest", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<AppReleaseRow>();

    if (!error && data && isValidStoragePath(data.file_path)) {
      return {
        configured: true,
        available: true,
        source: "database",
        id: data.id,
        filePath: data.file_path,
        version: data.version,
        fileName: data.file_name || getFileNameFromPath(data.file_path),
        fileSizeBytes:
          typeof data.file_size_bytes === "number" ? data.file_size_bytes : null,
        sha256: data.sha256,
        releaseNotes: data.release_notes,
        downloadUrl: "/api/download",
        downloadCount: typeof data.download_count === "number" ? data.download_count : null,
        updatedAt: data.created_at,
      };
    }
  } catch {
    // Table may not exist yet; fall through to direct Storage lookup.
  }

  // 2) Fallback: check Supabase Storage directly for SUPABASE_RELEASE_FILE_PATH.
  if (!isValidStoragePath(defaultPath)) {
    return unavailableRelease(true, "PgLens.exe");
  }

  const lastSlash = defaultPath.lastIndexOf("/");
  const folder = lastSlash >= 0 ? defaultPath.slice(0, lastSlash) : "";
  const fileName = getFileNameFromPath(defaultPath);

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
          downloadUrl: "/api/download",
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
            downloadUrl: "/api/download",
            downloadCount: null,
            updatedAt: head.headers.get("last-modified"),
          };
        }
      }
    }
  } catch {
    // Storage not ready or unreachable; return unavailable gracefully.
  }

  return unavailableRelease(true, fileName);
}

export async function getLatestRelease(): Promise<PublicReleaseInfo> {
  const resolved = await resolveLatestReleaseInternal();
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

export type DownloadResolution =
  | { ok: true; url: string; fileName: string; version: string | null }
  | {
      ok: false;
      code: "not_configured" | "release_not_found" | "storage_error";
      message: string;
    };

export async function resolveReleaseDownload(): Promise<DownloadResolution> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      code: "not_configured",
      message:
        "Supabase storage is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY for a public bucket).",
    };
  }

  const release = await resolveLatestReleaseInternal();
  if (!release.available || !release.filePath) {
    return {
      ok: false,
      code: "release_not_found",
      message:
        "No Windows release is currently available in Supabase Storage. Upload PgLens.exe to your configured bucket.",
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
