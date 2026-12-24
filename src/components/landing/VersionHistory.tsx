"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Check, Copy, Download } from "lucide-react";

import { Brace } from "@/components/landing/Brand";
import { GithubIcon, LinuxGlyph, MacGlyph, WindowsGlyph } from "@/components/pglens-icons";
import type { ReleaseHistoryEntry, ReleasePlatform } from "@/lib/releases";
import { SITE_CONFIG } from "@/lib/site";

type FilterTab = "all" | ReleasePlatform;

const PLATFORM_META: Record<ReleasePlatform, { label: string; Icon: typeof WindowsGlyph }> = {
  windows: { label: "Windows", Icon: WindowsGlyph },
  macos: { label: "macOS", Icon: MacGlyph },
  linux: { label: "Linux", Icon: LinuxGlyph },
};

function formatFileSize(bytes: number | null): string | null {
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

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function VersionHistory({
  history,
  detectedPlatform,
}: {
  history: ReleaseHistoryEntry[];
  detectedPlatform: ReleasePlatform | null;
}) {
  const [tab, setTab] = useState<FilterTab>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: history.length,
      windows: history.filter((item) => item.platform === "windows").length,
      macos: history.filter((item) => item.platform === "macos").length,
      linux: history.filter((item) => item.platform === "linux").length,
    }),
    [history],
  );

  const visible = useMemo(
    () => (tab === "all" ? history : history.filter((item) => item.platform === tab)),
    [history, tab],
  );

  const copySha = (id: string, sha256: string) => {
    void navigator.clipboard
      ?.writeText(sha256)
      .then(() => {
        setCopiedId(id);
        window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
      })
      .catch(() => undefined);
  };

  const tabs: ReadonlyArray<{ id: FilterTab; label: string; count: number }> = [
    { id: "all", label: "All", count: counts.all },
    { id: "windows", label: "Windows", count: counts.windows },
    { id: "macos", label: "macOS", count: counts.macos },
    { id: "linux", label: "Linux", count: counts.linux },
  ];

  return (
    <section className="section container" id="versions" aria-labelledby="versions-title">
      <div className="split-heading reveal">
        <Brace>Versions</Brace>
        <h2 id="versions-title">Every release, always up to date.</h2>
        <p>
          New builds published to Supabase are picked up automatically for Windows, macOS and
          Linux. Grab the newest version for your system or download an earlier release below.
        </p>
      </div>

      <div className="versions-panel reveal">
        <div className="versions-toolbar">
          <div className="versions-tabs" role="tablist" aria-label="Filter releases by operating system">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={tab === item.id ? "is-active" : undefined}
                onClick={() => setTab(item.id)}
              >
                {item.label}
                <span>{item.count}</span>
              </button>
            ))}
          </div>

          <a
            className="versions-github"
            href={SITE_CONFIG.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <GithubIcon size={15} />
            <span>GitHub Releases</span>
            <ArrowUpRight size={14} />
          </a>
        </div>

        {visible.length === 0 ? (
          <div className="versions-empty">
            <p className="versions-empty-title">
              {tab === "all"
                ? "No published builds found yet."
                : `No ${PLATFORM_META[tab].label} builds published yet.`}
            </p>
            <p>
              As soon as a build is uploaded to Supabase Storage (or published on GitHub Releases),
              it will appear here automatically and become the latest download for that OS.
            </p>
          </div>
        ) : (
          <ul className="versions-list">
            {visible.map((entry) => {
              const meta = PLATFORM_META[entry.platform];
              const sizeLabel = formatFileSize(entry.fileSizeBytes);
              const dateLabel = formatDate(entry.updatedAt);
              const isYourOs = detectedPlatform === entry.platform;

              return (
                <li
                  key={entry.id}
                  className={`version-row${entry.isLatest ? " is-latest" : ""}`}
                >
                  <div className="version-main">
                    <div className="version-head">
                      <span className="version-num mono">
                        {entry.version ? `v${entry.version}` : "Release"}
                      </span>
                      <span className="version-os">
                        <meta.Icon size={15} />
                        {meta.label}
                      </span>
                      {entry.isLatest ? <span className="version-badge is-latest">Latest</span> : null}
                      {entry.isLatest && isYourOs ? (
                        <span className="version-badge is-os">Detected</span>
                      ) : null}
                    </div>

                    <div className="version-meta mono">
                      <span>{entry.fileName}</span>
                      {sizeLabel ? <span>{sizeLabel}</span> : null}
                      {dateLabel ? <span>{dateLabel}</span> : null}
                      {typeof entry.downloadCount === "number" && entry.downloadCount > 0 ? (
                        <span>{entry.downloadCount.toLocaleString()} downloads</span>
                      ) : null}
                    </div>

                    {entry.releaseNotes ? (
                      <p className="version-notes">{entry.releaseNotes}</p>
                    ) : null}

                    {entry.sha256 ? (
                      <div className="version-sha mono">
                        <span>SHA-256: {entry.sha256}</span>
                        <button
                          type="button"
                          onClick={() => copySha(entry.id, entry.sha256!)}
                          aria-label={`Copy SHA-256 for ${entry.fileName}`}
                          title="Copy SHA-256 checksum"
                        >
                          {copiedId === entry.id ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <a className="btn-light btn-small version-download" href={entry.downloadUrl}>
                    <Download size={15} />
                    <span>Download</span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
