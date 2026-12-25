import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PgLensLanding } from "@/components/pglens-landing";
import {
  compareVersions,
  extractVersionFromFileName,
  formatBytes,
  isAllowedInstallerFile,
  isValidStoragePath,
  isValidUuid,
  type PublicReleaseInfo,
  type ReleaseHistoryEntry,
} from "@/lib/releases";

afterEach(() => {
  vi.restoreAllMocks();
});

const unavailableRelease: PublicReleaseInfo = {
  configured: false,
  available: false,
  source: "none",
  version: null,
  fileName: "PgLens.exe",
  fileSizeBytes: null,
  sha256: null,
  releaseNotes: null,
  downloadUrl: null,
  downloadCount: null,
  updatedAt: null,
};

const liveRelease: PublicReleaseInfo = {
  configured: true,
  available: true,
  source: "database",
  version: "1.2.0",
  fileName: "PgLens.exe",
  fileSizeBytes: 18_874_368,
  sha256: "abc123def456",
  releaseNotes: "Latest portable Windows build.",
  downloadUrl: "/api/download",
  downloadCount: 42,
  updatedAt: "2026-12-24T00:00:00Z",
};

describe("PgLens landing page", () => {
  it("renders the new hero, interactive preview, product tour, and coming-soon dialog", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify(unavailableRelease), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const { container } = render(<PgLensLanding initialRelease={unavailableRelease} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /Every table\. Every change\.\s*In focus\./i,
    );

    const preview = container.querySelector<HTMLElement>("#product-preview");
    expect(preview).not.toBeNull();
    const previewScope = within(preview!);

    expect(previewScope.getByText("acme_local")).toBeInTheDocument();

    fireEvent.click(previewScope.getByRole("button", { name: "Staging" }));
    expect(previewScope.getByText("acme_staging")).toBeInTheDocument();

    fireEvent.click(previewScope.getByRole("button", { name: /Recent changes/i }));
    expect(previewScope.getByText("Showing 2 of 6,168 rows")).toBeInTheDocument();

    fireEvent.change(previewScope.getByLabelText("Search demo rows"), {
      target: { value: "Olivia" },
    });
    expect(previewScope.getByText("Olivia Rhye")).toBeInTheDocument();
    expect(previewScope.queryByText("Phoenix Baker")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Edited cells/i }));
    expect(screen.getByRole("tab", { name: /Edited cells/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: /Download free/i }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("PgLens downloads")).toBeInTheDocument();
    await waitFor(() => {
      expect(within(dialog).getByRole("button", { name: /Got it/i })).toBeInTheDocument();
    });
  });

  it("shows live Supabase release metadata and download link when available", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify(liveRelease), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    render(<PgLensLanding initialRelease={liveRelease} />);

    // OS detection automatically turns the hero CTA into a direct download link for Windows in jsdom
    expect(screen.getByRole("link", { name: /Download for Windows v1\.2\.0/i })).toHaveAttribute(
      "href",
      "/api/download",
    );

    fireEvent.click(screen.getByRole("button", { name: /Get PgLens/i }));

    await waitFor(() => {
      expect(screen.getByText("PgLens downloads · v1.2.0")).toBeInTheDocument();
    });
    expect(screen.getByText("Latest portable Windows build.")).toBeInTheDocument();
    expect(screen.getByText("v1.2.0 · Ready · 18 MB")).toBeInTheDocument();
    expect(screen.getByText("SHA-256: abc123def456")).toBeInTheDocument();
    const winLinks = within(screen.getByRole("dialog")).getAllByRole("link", {
      name: /Download PgLens\.exe/i,
    });
    expect(winLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of winLinks) {
      expect(link).toHaveAttribute("href", "/api/download");
    }
  });

  it("renders multi-platform downloads and GitHub repository links", async () => {
    const allLive = {
      windows: { ...liveRelease, fileName: "PgLens.exe", downloadUrl: "/api/download" },
      macos: {
        ...liveRelease,
        fileName: "PgLens.dmg",
        fileSizeBytes: 98_566_144,
        sha256: "macsha",
        downloadUrl: "/api/download?platform=macos",
      },
      linux: {
        ...liveRelease,
        fileName: "PgLens.AppImage",
        fileSizeBytes: 104_857_600,
        sha256: "linuxsha",
        downloadUrl: "/api/download?platform=linux",
      },
    };

    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ ...allLive.windows, platforms: allLive }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    render(<PgLensLanding initialRelease={allLive.windows} initialReleases={allLive} />);

    const ghLinks = screen.getAllByRole("link", { name: /PgLens GitHub repository/i });
    expect(ghLinks.length).toBeGreaterThanOrEqual(2);
    expect(ghLinks[0]).toHaveAttribute("href", "https://github.com/ammar3040/pglen");

    expect(screen.getByRole("link", { name: /Download PgLens\.dmg/i })).toHaveAttribute(
      "href",
      "/api/download?platform=macos",
    );
    expect(screen.getByRole("link", { name: /Download PgLens\.AppImage/i })).toHaveAttribute(
      "href",
      "/api/download?platform=linux",
    );

    fireEvent.click(screen.getByRole("button", { name: /Get PgLens/i }));
    const dialog = screen.getByRole("dialog");
    const winLiveLinks = within(dialog).getAllByRole("link", { name: /PgLens\.exe/i });
    expect(winLiveLinks.length).toBeGreaterThanOrEqual(1);
    await waitFor(() => {
      expect(within(dialog).getByText("SHA-256: macsha")).toBeInTheDocument();
      expect(within(dialog).getByText("SHA-256: linuxsha")).toBeInTheDocument();
    });
  });

  it("renders version history tabs and filters releases by OS", async () => {
    const history: ReleaseHistoryEntry[] = [
      {
        id: "w-102",
        releaseId: "11111111-1111-4111-8111-111111111111",
        platform: "windows",
        source: "database",
        version: "1.0.2",
        fileName: "PgLens-1.0.2-win-x64-portable.exe",
        fileSizeBytes: 112_657_946,
        sha256: "win102sha",
        releaseNotes: "Redesigned UI and v2 logo.",
        downloadUrl: "/api/download",
        downloadCount: 12,
        updatedAt: "2026-12-24T11:00:00Z",
        isLatest: true,
      },
      {
        id: "w-101",
        releaseId: "22222222-2222-4222-8222-222222222222",
        platform: "windows",
        source: "database",
        version: "1.0.1",
        fileName: "PgLens-1.0.1-win-x64-portable.exe",
        fileSizeBytes: 111_000_000,
        sha256: null,
        releaseNotes: "Previous Windows release.",
        downloadUrl: "/api/download?platform=windows&id=22222222-2222-4222-8222-222222222222",
        downloadCount: 5,
        updatedAt: "2026-12-20T10:00:00Z",
        isLatest: false,
      },
      {
        id: "m-102",
        releaseId: "33333333-3333-4333-8333-333333333333",
        platform: "macos",
        source: "database",
        version: "1.0.2",
        fileName: "PgLens-1.0.2-mac-universal.dmg",
        fileSizeBytes: 98_566_144,
        sha256: null,
        releaseNotes: "Universal macOS build.",
        downloadUrl: "/api/download?platform=macos",
        downloadCount: 3,
        updatedAt: "2026-12-24T10:00:00Z",
        isLatest: true,
      },
    ];

    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            ...liveRelease,
            version: "1.0.2",
            history,
            latestVersion: "1.0.2",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const { container } = render(
      <PgLensLanding
        initialRelease={{ ...liveRelease, version: "1.0.2" }}
        initialHistory={history}
        initialLatestVersion="1.0.2"
      />,
    );

    const versionsSection = container.querySelector<HTMLElement>("#versions");
    expect(versionsSection).not.toBeNull();
    const scope = within(versionsSection!);

    await waitFor(() => {
      expect(scope.getByText("PgLens-1.0.2-win-x64-portable.exe")).toBeInTheDocument();
    });
    expect(scope.getByText("PgLens-1.0.1-win-x64-portable.exe")).toBeInTheDocument();
    expect(scope.getByText("PgLens-1.0.2-mac-universal.dmg")).toBeInTheDocument();

    fireEvent.click(scope.getByRole("tab", { name: /macOS/i }));
    expect(scope.getByText("PgLens-1.0.2-mac-universal.dmg")).toBeInTheDocument();
    expect(scope.queryByText("PgLens-1.0.1-win-x64-portable.exe")).not.toBeInTheDocument();
  });

  it("opens the suggestion & customization popup and submits feedback without login", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes("/api/suggestions")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, id: "abc-123" }), {
            status: 201,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify(liveRelease), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    });

    render(<PgLensLanding initialRelease={liveRelease} />);

    fireEvent.click(screen.getByRole("button", { name: /Open suggestion box/i }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Suggest an improvement")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Customization" }));
    fireEvent.change(within(dialog).getByLabelText(/Your suggestion or customization idea/i), {
      target: { value: "Please add custom keyboard shortcuts for switching environments." },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Send suggestion/i }));

    await waitFor(() => {
      expect(within(dialog).getByText(/saved securely/i)).toBeInTheDocument();
    });

    const postCall = fetchSpy.mock.calls.find(([u]) => String(u).includes("/api/suggestions"));
    expect(postCall).toBeDefined();
  });
});

describe("Release helpers", () => {
  it("validates storage paths, UUIDs, installer names, semver ordering, and formats file sizes", () => {
    expect(isValidStoragePath("windows/PgLens.exe")).toBe(true);
    expect(isValidStoragePath("PgLens.exe")).toBe(true);
    expect(isValidStoragePath("../secret.exe")).toBe(false);
    expect(isValidStoragePath("/windows/PgLens.exe")).toBe(false);
    expect(isValidStoragePath("windows\\PgLens.exe")).toBe(false);
    expect(isValidStoragePath("")).toBe(false);

    expect(isValidUuid("11111111-1111-4111-8111-111111111111")).toBe(true);
    expect(isValidUuid("not-a-uuid")).toBe(false);

    expect(isAllowedInstallerFile("windows", "PgLens-1.0.2-win-x64-portable.exe")).toBe(true);
    expect(isAllowedInstallerFile("windows", "PgLens-1.0.2.exe.blockmap")).toBe(false);
    expect(isAllowedInstallerFile("macos", "PgLens-1.0.2-mac-universal.dmg")).toBe(true);
    expect(isAllowedInstallerFile("linux", "PgLens-1.0.2-linux-x64.AppImage")).toBe(true);
    expect(isAllowedInstallerFile("linux", "latest-linux.yml")).toBe(false);

    expect(extractVersionFromFileName("PgLens-1.0.2-win-x64-portable.exe")).toBe("1.0.2");
    expect(extractVersionFromFileName("PgLens-v2.1.0-beta.1.dmg")).toBe("2.1.0-beta.1");
    expect(extractVersionFromFileName("PgLens.exe")).toBeNull();

    const ordered = ["1.0.2", "1.0.10", "1.0.1", "2.0.0-alpha.1", "2.0.0"].sort(compareVersions);
    expect(ordered).toEqual(["2.0.0", "2.0.0-alpha.1", "1.0.10", "1.0.2", "1.0.1"]);

    expect(formatBytes(null)).toBeNull();
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(18_874_368)).toBe("18 MB");
  });
});
