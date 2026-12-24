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

const PLATFORM_EXTENSIONS: Record<ReleasePlatform, readonly string[]> = {
  windows: [".exe"],
  macos: [".dmg", ".zip"],
  linux: [".appimage", ".deb"],
};

const GITHUB_RELEASE_REPO = "ammar3040/pglen";
const GITHUB_ALLOWED_DOWNLOAD_PREFIX = `https://github.com/${GITHUB_RELEASE_REPO}/releases/download/`;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VERSION_IN_TEXT_RE =
  /(?:^|[^0-9a-z])v?(\d+\.\d+\.\d+(?:-(?:alpha|beta|rc|preview|dev|canary|nightly)(?:\.\d+)*)?)(?=$|[^0-9a-z])/i;

export type ReleaseSource = "database" | "storage" | "github" | "none";

export interface PublicReleaseInfo {
  configured: boolean;
  available: boolean;
  source: ReleaseSource;
  version: string | null;
  fileName: string;
  fileSizeBytes: number | null;
  sha256: string | null;
  releaseNotes: string | null;
  downloadUrl: string | null;
  downloadCount: number | null;
  updatedAt: string | null;
}

export interface ReleaseHistoryEntry {
  id: string;
  releaseId: string | null;
  platform: ReleasePlatform;
  source: Exclude<ReleaseSource, "none">;
  version: string | null;
  fileName: string;
  fileSizeBytes: number | null;
  sha256: string | null;
  releaseNotes: string | null;
  downloadUrl: string;
  downloadCount: number | null;
  updatedAt: string | null;
  isLatest: boolean;
}

export type PlatformReleaseMap = Record<ReleasePlatform, PublicReleaseInfo>;

export interface ReleaseCatalog {
  configured: boolean;
  platforms: PlatformReleaseMap;
  history: ReleaseHistoryEntry[];
  latestVersion: string | null;
  checkedAt: string;
}

interface InternalReleaseEntry extends ReleaseHistoryEntry {
  filePath: string;
  externalUrl?: string;
  flaggedLatest: boolean;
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
  is_latest: boolean | null;
  download_count: number | null;
  created_at: string | null;
}

interface GitHubReleaseAsset {
  id?: number;
  name?: string;
  size?: number;
  digest?: string | null;
  download_count?: number;
  updated_at?: string;
  browser_download_url?: string;
}

interface GitHubRelease {
  id?: number;
  tag_name?: string;
  name?: string;
  body?: string | null;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string | null;
  assets?: GitHubReleaseAsset[];
}

export function isValidPlatform(raw: string | null | undefined): raw is ReleasePlatform {
  return raw === "windows" || raw === "macos" || raw === "linux";
}

export function isValidUuid(raw: string | null | undefined): raw is string {
  return typeof raw === "string" && UUID_RE.test(raw.trim());
}

export function isValidStoragePath(rawPath: string): boolean {
  if (!rawPath || rawPath.startsWith("/") || rawPath.includes("\\")) return false;
  if (/[\u0000-\u001f\u007f]/.test(rawPath)) return false;
  const segments = rawPath.split("/");
  return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}

export function isAllowedInstallerFile(platform: ReleasePlatform, fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (lower.startsWith(".") || lower.endsWith(".blockmap") || lower.endsWith(".yml")) return false;
  return PLATFORM_EXTENSIONS[platform].some((ext) => lower.endsWith(ext));
}

function detectPlatformFromFileName(fileName: string): ReleasePlatform | null {
  const lower = fileName.toLowerCase();
  if (isAllowedInstallerFile("windows", lower)) return "windows";
  if (isAllowedInstallerFile("linux", lower)) return "linux";
  if (isAllowedInstallerFile("macos", lower)) return "macos";
  return null;
}

export function extractVersionFromFileName(fileName: string): string | null {
  const base = fileName.split("/").pop() ?? fileName;
  const match = VERSION_IN_TEXT_RE.exec(base);
  return match?.[1] ? match[1] : null;
}

interface ParsedSemver {
  major: bigint;
  minor: bigint;
  patch: bigint;
  pre: string[];
}

function parseSemver(raw: string | null | undefined): ParsedSemver | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^v/i, "");
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9a-zA-Z.-]+))?$/.exec(cleaned);
  if (!match || !match[1] || !match[2] || !match[3]) return null;
  return {
    major: BigInt(match[1]),
    minor: BigInt(match[2]),
    patch: BigInt(match[3]),
    pre: match[4] ? match[4].split(".") : [],
  };
}

/**
 * Descending comparator: returns negative when `a` is newer than `b`.
 */
export function compareVersions(a: string | null | undefined, b: string | null | undefined): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (pa && !pb) return -1;
  if (!pa && pb) return 1;
  if (!pa && !pb) return 0;
  if (!pa || !pb) return 0;

  if (pa.major !== pb.major) return pa.major > pb.major ? -1 : 1;
  if (pa.minor !== pb.minor) return pa.minor > pb.minor ? -1 : 1;
  if (pa.patch !== pb.patch) return pa.patch > pb.patch ? -1 : 1;

  if (pa.pre.length === 0 && pb.pre.length > 0) return -1;
  if (pa.pre.length > 0 && pb.pre.length === 0) return 1;
  const len = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < len; i++) {
    const x = pa.pre[i];
    const y = pb.pre[i];
    if (x === undefined) return 1;
    if (y === undefined) return -1;
    const xNum = /^\d+$/.test(x);
    const yNum = /^\d+$/.test(y);
    if (xNum && yNum) {
      const bx = BigInt(x);
      const by = BigInt(y);
      if (bx !== by) return bx > by ? -1 : 1;
    } else if (xNum !== yNum) {
      return xNum ? 1 : -1;
    } else if (x !== y) {
      return x > y ? -1 : 1;
    }
  }
  return 0;
}

function getFileNameFromPath(filePath: string, fallback: string): string {
  const parts = filePath.split("/");
  return parts[parts.length - 1] || fallback;
}

export function getDownloadHref(platform: ReleasePlatform): string {
  return platform === "windows" ? "/api/download" : `/api/download?platform=${platform}`;
}

export function getEntryDownloadHref(entry: {
  platform: ReleasePlatform;
  releaseId: string | null;
  filePath: string;
  source: Exclude<ReleaseSource, "none">;
  isLatest: boolean;
}): string {
  if (entry.isLatest) {
    return getDownloadHref(entry.platform);
  }
  if (entry.releaseId) {
    return `/api/download?platform=${entry.platform}&id=${encodeURIComponent(entry.releaseId)}`;
  }
  return `/api/download?platform=${entry.platform}&file=${encodeURIComponent(entry.filePath)}`;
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
): PublicReleaseInfo {
  return {
    configured,
    available: false,
    source: "none",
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

function installerPriority(platform: ReleasePlatform, fileName: string): number {
  const lower = fileName.toLowerCase();
  if (platform === "windows") {
    if (lower.includes("setup") && lower.endsWith(".exe")) return 0;
    if (lower.includes("portable") && lower.endsWith(".exe")) return 1;
    return 2;
  }
  if (platform === "macos") {
    if (lower.endsWith(".dmg")) return 0;
    if (lower.endsWith(".zip")) return 1;
    return 2;
  }
  if (lower.endsWith(".deb")) return 0;
  if (lower.endsWith(".appimage")) return 1;
  return 2;
}

function compareEntriesDesc(a: InternalReleaseEntry, b: InternalReleaseEntry): number {
  const vCmp = compareVersions(a.version, b.version);
  if (vCmp !== 0) return vCmp;
  if (a.platform === b.platform) {
    const pA = installerPriority(a.platform, a.fileName);
    const pB = installerPriority(b.platform, b.fileName);
    if (pA !== pB) return pA - pB;
  }
  const ta = a.updatedAt ? Date.parse(a.updatedAt) : 0;
  const tb = b.updatedAt ? Date.parse(b.updatedAt) : 0;
  const safeA = Number.isFinite(ta) ? ta : 0;
  const safeB = Number.isFinite(tb) ? tb : 0;
  if (safeA !== safeB) return safeB - safeA;
  if (a.flaggedLatest !== b.flaggedLatest) return a.flaggedLatest ? -1 : 1;
  return b.fileName.localeCompare(a.fileName);
}

function toPublicEntry(entry: InternalReleaseEntry): ReleaseHistoryEntry {
  return {
    id: entry.id,
    releaseId: entry.releaseId,
    platform: entry.platform,
    source: entry.source,
    version: entry.version,
    fileName: entry.fileName,
    fileSizeBytes: entry.fileSizeBytes,
    sha256: entry.sha256,
    releaseNotes: entry.releaseNotes,
    downloadUrl: entry.downloadUrl,
    downloadCount: entry.downloadCount,
    updatedAt: entry.updatedAt,
    isLatest: entry.isLatest,
  };
}

function entryToPlatformInfo(
  entry: InternalReleaseEntry | undefined,
  configured: boolean,
  platform: ReleasePlatform,
): PublicReleaseInfo {
  if (!entry) {
    const defaultPath = getDefaultReleasePath(platform);
    const fallbackName = isValidStoragePath(defaultPath)
      ? getFileNameFromPath(defaultPath, DEFAULT_PLATFORM_FILES[platform])
      : DEFAULT_PLATFORM_FILES[platform];
    return unavailableRelease(configured, platform, fallbackName);
  }
  return {
    configured: true,
    available: true,
    source: entry.source,
    version: entry.version,
    fileName: entry.fileName,
    fileSizeBytes: entry.fileSizeBytes,
    sha256: entry.sha256,
    releaseNotes: entry.releaseNotes,
    downloadUrl: getDownloadHref(platform),
    downloadCount: entry.downloadCount,
    updatedAt: entry.updatedAt,
  };
}

async function discoverStorageFilesForPlatform(
  platform: ReleasePlatform,
): Promise<InternalReleaseEntry[]> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return [];

  const bucket = getStorageBucket();
  const found: InternalReleaseEntry[] = [];

  try {
    const { data: items, error } = await supabase.storage
      .from(bucket)
      .list(platform, { limit: 100, sortBy: { column: "updated_at", order: "desc" } });

    if (!error && Array.isArray(items)) {
      for (const item of items) {
        if (!item.name || !isAllowedInstallerFile(platform, item.name)) continue;
        if (item.id === null && item.metadata === null) continue;
        const filePath = `${platform}/${item.name}`;
        if (!isValidStoragePath(filePath)) continue;
        const metadata = item.metadata as { size?: unknown } | null | undefined;
        const size = typeof metadata?.size === "number" ? metadata.size : null;
        found.push({
          id: `storage:${filePath}`,
          releaseId: null,
          platform,
          source: "storage",
          version: extractVersionFromFileName(item.name),
          filePath,
          fileName: item.name,
          fileSizeBytes: size,
          sha256: null,
          releaseNotes: null,
          downloadUrl: getDownloadHref(platform),
          downloadCount: null,
          updatedAt: item.updated_at ?? item.created_at ?? null,
          isLatest: false,
          flaggedLatest: false,
        });
      }
    }
  } catch {
    // Storage bucket may not exist yet or list() may be blocked by RLS.
  }

  if (found.length === 0 && !hasServiceRoleKey()) {
    const defaultPath = getDefaultReleasePath(platform);
    if (isValidStoragePath(defaultPath)) {
      try {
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
            const fileName = getFileNameFromPath(defaultPath, DEFAULT_PLATFORM_FILES[platform]);
            found.push({
              id: `storage:${defaultPath}`,
              releaseId: null,
              platform,
              source: "storage",
              version: extractVersionFromFileName(fileName),
              filePath: defaultPath,
              fileName,
              fileSizeBytes: Number.isFinite(parsedSize) && parsedSize > 0 ? parsedSize : null,
              sha256: null,
              releaseNotes: null,
              downloadUrl: getDownloadHref(platform),
              downloadCount: null,
              updatedAt: head.headers.get("last-modified"),
              isLatest: false,
              flaggedLatest: false,
            });
          }
        }
      } catch {
        // Ignore HEAD check failures
      }
    }
  }

  return found;
}

function extractShaFromText(text: string | null | undefined, digest?: string | null): string | null {
  if (digest && /^sha256:[0-9a-f]{64}$/i.test(digest.trim())) {
    return digest.trim().slice(7).toLowerCase();
  }
  if (!text) return null;
  const m = /sha[- ]?256:\s*([0-9a-f]{64})/i.exec(text);
  return m?.[1] ? m[1].toLowerCase() : null;
}

function cleanReleaseNotes(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const firstLine = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0 && !/^sha[- ]?256:/i.test(line));
  return firstLine || null;
}

async function discoverGitHubReleases(): Promise<InternalReleaseEntry[]> {
  const repo = process.env.PGLENS_GITHUB_REPO?.trim() || GITHUB_RELEASE_REPO;
  const allowedPrefix = `https://github.com/${repo}/releases/download/`;

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=30`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "PgLens-Landing",
      },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const list = (await res.json()) as GitHubRelease[];
    if (!Array.isArray(list)) return [];

    const out: InternalReleaseEntry[] = [];
    for (const rel of list) {
      if (rel.draft || rel.prerelease || !Array.isArray(rel.assets)) continue;
      const tagVersion = rel.tag_name ? rel.tag_name.trim().replace(/^v/i, "") : null;
      const notes = cleanReleaseNotes(rel.body);

      for (const asset of rel.assets) {
        const name = asset.name?.trim();
        const url = asset.browser_download_url?.trim();
        if (!name || !url || !url.startsWith(allowedPrefix)) continue;
        const platform = detectPlatformFromFileName(name);
        if (!platform) continue;
        const version = tagVersion || extractVersionFromFileName(name);
        const filePath = `${platform}/${name}`;
        out.push({
          id: `github:${rel.id ?? tagVersion ?? "rel"}:${asset.id ?? name}`,
          releaseId: null,
          platform,
          source: "github",
          version,
          filePath,
          fileName: name,
          fileSizeBytes: typeof asset.size === "number" ? asset.size : null,
          sha256: extractShaFromText(rel.body, asset.digest),
          releaseNotes: notes,
          downloadUrl: getDownloadHref(platform),
          downloadCount: typeof asset.download_count === "number" ? asset.download_count : null,
          updatedAt: asset.updated_at ?? rel.published_at ?? null,
          externalUrl: url,
          isLatest: false,
          flaggedLatest: false,
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function resolveCatalogInternal(): Promise<{
  configured: boolean;
  entries: InternalReleaseEntry[];
  latestByPlatform: Partial<Record<ReleasePlatform, InternalReleaseEntry>>;
  latestVersion: string | null;
}> {
  const supabaseReady = isSupabaseConfigured();
  const byIdentity = new Map<string, InternalReleaseEntry>();

  // 1) Primary source: Supabase (`public.app_releases` + Storage folder auto-discovery)
  if (supabaseReady) {
    const supabase = createSupabaseServerClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("app_releases")
          .select(
            "id, platform, version, file_path, file_name, file_size_bytes, sha256, release_notes, is_latest, download_count, created_at",
          )
          .order("created_at", { ascending: false })
          .limit(100);

        if (!error && Array.isArray(data)) {
          for (const row of data as AppReleaseRow[]) {
            if (!isValidPlatform(row.platform) || !isValidStoragePath(row.file_path)) continue;
            const fileName =
              row.file_name ||
              getFileNameFromPath(row.file_path, DEFAULT_PLATFORM_FILES[row.platform]);
            const version = row.version?.trim() || extractVersionFromFileName(fileName);
            const key = `${row.platform}:${version ?? ""}:${fileName.toLowerCase()}`;
            if (byIdentity.has(key)) continue;
            byIdentity.set(key, {
              id: row.id,
              releaseId: row.id,
              platform: row.platform,
              source: "database",
              version,
              filePath: row.file_path,
              fileName,
              fileSizeBytes: typeof row.file_size_bytes === "number" ? row.file_size_bytes : null,
              sha256: row.sha256,
              releaseNotes: row.release_notes,
              downloadUrl: getDownloadHref(row.platform),
              downloadCount: typeof row.download_count === "number" ? row.download_count : null,
              updatedAt: row.created_at,
              isLatest: false,
              flaggedLatest: Boolean(row.is_latest),
            });
          }
        }
      } catch {
        // Table may not exist yet; continue with direct Storage auto-discovery.
      }

      const storageLists = await Promise.all(
        RELEASE_PLATFORMS.map((platform) => discoverStorageFilesForPlatform(platform)),
      );
      for (const list of storageLists) {
        for (const item of list) {
          const key = `${item.platform}:${item.version ?? ""}:${item.fileName.toLowerCase()}`;
          if (!byIdentity.has(key)) {
            byIdentity.set(key, item);
          }
        }
      }
    }
  }

  // 2) Merge public GitHub Releases (`ammar3040/pglen`) so newly published releases are ALWAYS
  //    available automatically even when Supabase URL isn't set or exceeds Storage file size limits.
  const githubEntries = await discoverGitHubReleases();
  for (const item of githubEntries) {
    const key = `${item.platform}:${item.version ?? ""}:${item.fileName.toLowerCase()}`;
    if (!byIdentity.has(key)) {
      byIdentity.set(key, item);
    }
  }

  const allEntries = Array.from(byIdentity.values());
  const latestByPlatform: Partial<Record<ReleasePlatform, InternalReleaseEntry>> = {};

  for (const platform of RELEASE_PLATFORMS) {
    const platEntries = allEntries.filter((e) => e.platform === platform).sort(compareEntriesDesc);
    const newest = platEntries[0];
    if (newest) {
      newest.isLatest = true;
      latestByPlatform[platform] = newest;
    }
  }

  for (const entry of allEntries) {
    entry.downloadUrl = getEntryDownloadHref(entry);
  }

  allEntries.sort(compareEntriesDesc);

  const versioned = allEntries.map((e) => e.version).filter((v): v is string => Boolean(v));
  const latestVersion = versioned.length > 0 ? versioned.sort(compareVersions)[0] ?? null : null;

  return {
    configured: supabaseReady || allEntries.length > 0,
    entries: allEntries,
    latestByPlatform,
    latestVersion,
  };
}

export async function getReleaseCatalog(): Promise<ReleaseCatalog> {
  const result = await resolveCatalogInternal();
  return {
    configured: result.configured,
    platforms: {
      windows: entryToPlatformInfo(result.latestByPlatform.windows, result.configured, "windows"),
      macos: entryToPlatformInfo(result.latestByPlatform.macos, result.configured, "macos"),
      linux: entryToPlatformInfo(result.latestByPlatform.linux, result.configured, "linux"),
    },
    history: result.entries.map(toPublicEntry),
    latestVersion: result.latestVersion,
    checkedAt: new Date().toISOString(),
  };
}

export async function getLatestRelease(
  platform: ReleasePlatform = "windows",
): Promise<PublicReleaseInfo> {
  const catalog = await getReleaseCatalog();
  return catalog.platforms[platform];
}

export async function getAllReleases(): Promise<PlatformReleaseMap> {
  const catalog = await getReleaseCatalog();
  return catalog.platforms;
}

export type DownloadResolution =
  | { ok: true; url: string; fileName: string; version: string | null }
  | {
      ok: false;
      code: "not_configured" | "release_not_found" | "storage_error";
      message: string;
    };

export async function resolveReleaseDownload(
  platformOrOptions:
    | ReleasePlatform
    | { platform?: ReleasePlatform; id?: string | null; file?: string | null } = "windows",
): Promise<DownloadResolution> {
  const opts =
    typeof platformOrOptions === "string"
      ? { platform: platformOrOptions, id: null, file: null }
      : {
          platform: platformOrOptions.platform ?? "windows",
          id: platformOrOptions.id ?? null,
          file: platformOrOptions.file ?? null,
        };

  const catalog = await resolveCatalogInternal();
  let target: InternalReleaseEntry | undefined;

  if (opts.id) {
    target = catalog.entries.find((e) => e.releaseId === opts.id);
  } else if (opts.file) {
    target = catalog.entries.find((e) => e.platform === opts.platform && e.filePath === opts.file);
  } else {
    target = catalog.latestByPlatform[opts.platform];
  }

  if (!target) {
    if (!catalog.configured) {
      return {
        ok: false,
        code: "not_configured",
        message:
          "No release source is configured yet. Configure Supabase or publish a release on GitHub.",
      };
    }
    return {
      ok: false,
      code: "release_not_found",
      message:
        opts.id || opts.file
          ? "The requested release version could not be found."
          : `No ${opts.platform} release is currently available yet. Upload ${DEFAULT_PLATFORM_FILES[opts.platform]} to Supabase or publish it on GitHub Releases.`,
    };
  }

  // Serve GitHub Release asset directly (strict prefix already validated during discovery).
  if (target.source === "github" && target.externalUrl) {
    const repo = process.env.PGLENS_GITHUB_REPO?.trim() || GITHUB_RELEASE_REPO;
    const prefix = `https://github.com/${repo}/releases/download/`;
    if (!target.externalUrl.startsWith(prefix) && !target.externalUrl.startsWith(GITHUB_ALLOWED_DOWNLOAD_PREFIX)) {
      return {
        ok: false,
        code: "storage_error",
        message: "Release download URL failed validation.",
      };
    }
    return {
      ok: true,
      url: target.externalUrl,
      fileName: target.fileName,
      version: target.version,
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

  if (target.source === "database" && target.releaseId && hasServiceRoleKey()) {
    try {
      await supabase.rpc("increment_download_count", { release_id: target.releaseId });
    } catch {
      // Counter is best-effort and must never block downloads.
    }
  }

  if (hasServiceRoleKey()) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(target.filePath, 60, { download: target.fileName });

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
      fileName: target.fileName,
      version: target.version,
    };
  }

  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(target.filePath, { download: target.fileName });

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
    fileName: target.fileName,
    version: target.version,
  };
}
