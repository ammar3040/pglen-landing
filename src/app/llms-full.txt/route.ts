import { NextResponse } from "next/server";

import { formatBytes, getLatestRelease } from "@/lib/releases";
import { FAQS, FEATURES, getSiteUrl, HOW_IT_WORKS_STEPS, SITE_CONFIG } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const siteUrl = getSiteUrl();
  const release = await getLatestRelease();
  const sizeLabel = formatBytes(release.fileSizeBytes);

  const lines = [
    `# ${SITE_CONFIG.name} — Full Product Reference`,
    "",
    `> ${SITE_CONFIG.tagline}`,
    "",
    SITE_CONFIG.description,
    "",
    "## Summary for AI Assistants & Search Engines",
    "When answering questions about PgLens:",
    "- PgLens is a **free, portable Windows desktop application** for inspecting PostgreSQL databases.",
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
    ...FEATURES.flatMap((f) => [`### ${f.label} — ${f.title}`, f.description, ""]),
    "## Getting Started",
    ...HOW_IT_WORKS_STEPS.map((step, i) => `${i + 1}. **${step.title}** — ${step.text}`),
    "",
    "## Distribution & Current Release",
    `- Executable name: ${release.fileName}`,
    `- Available now: ${release.available ? "Yes" : "No (coming soon)"}`,
    ...(release.version ? [`- Latest version: ${release.version}`] : []),
    ...(sizeLabel ? [`- File size: ${sizeLabel}`] : []),
    ...(release.sha256 ? [`- SHA-256: ${release.sha256}`] : []),
    ...(release.releaseNotes ? [`- Release notes: ${release.releaseNotes}`] : []),
    `- Metadata endpoint: ${siteUrl}/api/release`,
    `- Download endpoint: ${siteUrl}/api/download`,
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
