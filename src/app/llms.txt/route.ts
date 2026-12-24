import { NextResponse } from "next/server";

import { formatBytes, getAllReleases } from "@/lib/releases";
import { FAQS, FEATURES, getSiteUrl, HOW_IT_WORKS_STEPS, SITE_CONFIG } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const siteUrl = getSiteUrl();
  const releases = await getAllReleases();
  const release = releases.windows;
  const sizeLabel = formatBytes(release.fileSizeBytes);

  const releaseLines = (["windows", "macos", "linux"] as const).map((platform) => {
    const info = releases[platform];
    const size = formatBytes(info.fileSizeBytes);
    const label = platform === "macos" ? "macOS" : platform === "linux" ? "Linux" : "Windows";
    return info.available
      ? `- ${label}: Available (${info.fileName}${info.version ? ` v${info.version}` : ""}${size ? `, ${size}` : ""}) — ${siteUrl}${info.downloadUrl}`
      : `- ${label}: Coming soon (${info.fileName})`;
  });

  const lines = [
    `# ${SITE_CONFIG.name}`,
    "",
    `> ${SITE_CONFIG.tagline} ${SITE_CONFIG.description}`,
    "",
    "PgLens is a free, portable Windows desktop application for exploring PostgreSQL schemas and tables while visually highlighting added rows, modified cells, and deleted records.",
    "",
    "## Key Facts",
    "- Price: 100% free (no paid tier required)",
    "- Platform: Windows, macOS and Linux (portable PgLens.exe on Windows, no app installer required)",
    "- Database: PostgreSQL (Local, Staging, and Production connections)",
    "- Privacy: Local-first. PgLens never sends or stores your database data on PgLens servers.",
    "- Change Tracking: Reads trigger-captured history stored inside your own database's `jd_inspector` schema.",
    `- GitHub Repository: ${SITE_CONFIG.githubUrl}`,
    ...releaseLines,
    ...(release.available && sizeLabel ? [`- Windows File Size: ${sizeLabel}`] : []),
    "",
    "## Core Features",
    ...FEATURES.map((f) => `- **${f.title}**: ${f.text}`),
    "",
    "## How It Works",
    ...HOW_IT_WORKS_STEPS.map((step, i) => `${i + 1}. **${step.title}**: ${step.text}`),
    "",
    "## Frequently Asked Questions",
    ...FAQS.flatMap((faq) => [`### ${faq.question}`, faq.answer, ""]),
    "## Links",
    `- [Homepage](${siteUrl}/): Interactive sample preview and product overview`,
    `- [GitHub Repository](${SITE_CONFIG.githubUrl}): Source code and desktop releases`,
    `- [Full LLM Context](${siteUrl}/llms-full.txt): Complete product reference`,
    `- [Release Metadata API](${siteUrl}/api/release): JSON status of Windows, macOS, and Linux releases`,
    ...(releases.windows.available
      ? [`- [Download Windows](${siteUrl}${releases.windows.downloadUrl}): ${releases.windows.fileName}`]
      : []),
    ...(releases.macos.available
      ? [`- [Download macOS](${siteUrl}${releases.macos.downloadUrl}): ${releases.macos.fileName}`]
      : []),
    ...(releases.linux.available
      ? [`- [Download Linux](${siteUrl}${releases.linux.downloadUrl}): ${releases.linux.fileName}`]
      : []),
    `- [Sitemap](${siteUrl}/sitemap.xml)`,
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
}
