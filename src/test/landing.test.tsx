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
  it("renders the hero, interactive preview, and coming-soon dialog", async () => {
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
    expect(previewScope.getByText("Showing 3 of 1,028 rows")).toBeInTheDocument();

    fireEvent.change(previewScope.getByLabelText("Search demo rows"), {
      target: { value: "Olivia" },
    });
    expect(previewScope.getByText("Olivia Rhye")).toBeInTheDocument();
    expect(previewScope.queryByText("Phoenix Baker")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Download for Windows/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Got it/i })).toBeInTheDocument();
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

    fireEvent.click(screen.getByRole("button", { name: /Download for Windows/i }));

    await waitFor(() => {
      expect(screen.getByText("PgLens for Windows v1.2.0")).toBeInTheDocument();
    });
    expect(screen.getByText("Latest portable Windows build.")).toBeInTheDocument();
    expect(screen.getByText("No installer needed · 18 MB")).toBeInTheDocument();
    expect(screen.getByText("SHA-256: abc123def456")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Download PgLens\.exe/i })).toHaveAttribute(
      "href",
      "/api/download",
    );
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
