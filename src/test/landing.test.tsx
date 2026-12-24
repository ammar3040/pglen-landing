import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PgLensLanding } from "@/components/pglens-landing";
import { formatBytes, isValidStoragePath, type PublicReleaseInfo } from "@/lib/releases";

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
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(unavailableRelease), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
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
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(liveRelease), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    render(<PgLensLanding initialRelease={liveRelease} />);

    fireEvent.click(screen.getByRole("button", { name: /Download free/i }));

    await waitFor(() => {
      expect(screen.getByText("PgLens downloads · v1.2.0")).toBeInTheDocument();
    });
    expect(screen.getByText("Latest portable Windows build.")).toBeInTheDocument();
    expect(screen.getByText("Ready · 18 MB")).toBeInTheDocument();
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

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ...allLive.windows, platforms: allLive }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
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

    fireEvent.click(screen.getByRole("button", { name: /Download free/i }));
    const dialog = screen.getByRole("dialog");
    const winLiveLinks = within(dialog).getAllByRole("link", { name: /PgLens\.exe/i });
    expect(winLiveLinks.length).toBeGreaterThanOrEqual(1);
    await waitFor(() => {
      expect(within(dialog).getByText("SHA-256: macsha")).toBeInTheDocument();
      expect(within(dialog).getByText("SHA-256: linuxsha")).toBeInTheDocument();
    });
  });
});

describe("Release helpers", () => {
  it("validates storage paths and formats file sizes", () => {
    expect(isValidStoragePath("windows/PgLens.exe")).toBe(true);
    expect(isValidStoragePath("PgLens.exe")).toBe(true);
    expect(isValidStoragePath("../secret.exe")).toBe(false);
    expect(isValidStoragePath("/windows/PgLens.exe")).toBe(false);
    expect(isValidStoragePath("windows\\PgLens.exe")).toBe(false);
    expect(isValidStoragePath("")).toBe(false);

    expect(formatBytes(null)).toBeNull();
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(18_874_368)).toBe("18 MB");
  });
});
