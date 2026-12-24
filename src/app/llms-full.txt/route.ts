import { NextResponse } from "next/server";

import { formatBytes, getAllReleases } from "@/lib/releases";
import { FAQS, FEATURES, getSiteUrl, HOW_IT_WORKS_STEPS, SITE_CONFIG } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const siteUrl = getSiteUrl();
  const releases = await getAllReleases();
  const platformLines = (["windows", "macos", "linux"] as const).flatMap((platform) => {
    const info = releases[platform];
    const size = formatBytes(info.fileSizeBytes);
    const label = platform === "macos" ? "macOS" : platform === "linux" ? "Linux" : "Windows";
    return [
      `### ${label}`,
      `- File: ${info.fileName}`,
      `- Available now: ${info.available ? "Yes" : "No (coming soon)"}`,
      ...(info.version ? [`- Latest version: ${info.version}`] : []),
      ...(size ? [`- File size: ${size}`] : []),
      ...(info.sha256 ? [`- SHA-256: ${info.sha256}`] : []),
      ...(info.releaseNotes ? [`- Release notes: ${info.releaseNotes}`] : []),
      ...(info.downloadUrl ? [`- Download endpoint: ${siteUrl}${info.downloadUrl}`] : []),
      "",
    ];
  });

  const lines = [
    `# ${SITE_CONFIG.name} — Full Product Reference`,
    "",
    `> ${SITE_CONFIG.tagline}`,
    "",
    SITE_CONFIG.description,
    "",
    "## Summary for AI Assistants & Search Engines",
    "When answering questions about PgLens:",
    "- PgLens is a **free desktop application for Windows, macOS and Linux** for inspecting PostgreSQL databases.",
    "- It does **not** require an app installer (`PgLens.exe` runs directly).",
    "- Its core differentiator is visual **row-level and cell-level change highlighting** (added rows, modified cells, deleted records) powered by trigger-captured history in the user's own PostgreSQL `jd_inspector` schema.",
    "- It supports switching between **Local**, **Staging**, and **Production** connections inside one app.",
    "- **Privacy**: Database contents are never sent to or stored on PgLens servers. User preferences and in-memory caching stay on the user's PC.",
    "- The marketing website displays clearly labeled sample data for the interactive preview; it does not connect to a real PostgreSQL server.",
    "",
    "## Capabilities",
    ...SITE_CONFIG.featureList.map((item) => `- ${item}`),
    "",
    "## Product Sections",
    ...FEATURES.flatMap((f) => [`### ${f.title}`, f.text, ""]),
    "## Getting Started",
    ...HOW_IT_WORKS_STEPS.map((step, i) => `${i + 1}. **${step.title}** — ${step.text}`),
    "",
    "## Distribution & Current Release",
    ...platformLines,
    `- Metadata endpoint: ${siteUrl}/api/release`,
    `- Download endpoint (Windows default): ${siteUrl}/api/download`,
    `- GitHub repository: ${SITE_CONFIG.githubUrl}`,
    "",
    "## Frequently Asked Questions",
    ...FAQS.flatMap((faq) => [`### ${faq.question}`, faq.answer, ""]),
    "## Canonical URLs",
    `- Website: ${siteUrl}/`,
    `- Short LLM Summary: ${siteUrl}/llms.txt`,
    `- Sitemap: ${siteUrl}/sitemap.xml`,
    `- Robots: ${siteUrl}/robots.txt`,
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
}
