import { NextResponse } from "next/server";

import { formatBytes, getLatestRelease } from "@/lib/releases";
import { FAQS, FEATURES, getSiteUrl, HOW_IT_WORKS_STEPS, SITE_CONFIG } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const siteUrl = getSiteUrl();
  const release = await getLatestRelease();
  const sizeLabel = formatBytes(release.fileSizeBytes);

  const releaseLine = release.available
    ? `- Status: Available for free download (${release.fileName}${release.version ? ` v${release.version}` : ""}${sizeLabel ? `, ${sizeLabel}` : ""})`
    : `- Status: Free portable Windows release coming soon (PgLens.exe)`;

  const lines = [
    `# ${SITE_CONFIG.name}`,
    "",
    `> ${SITE_CONFIG.tagline} ${SITE_CONFIG.description}`,
    "",
    "PgLens is a free, portable Windows desktop application for exploring PostgreSQL schemas and tables while visually highlighting added rows, modified cells, and deleted records.",
    "",
    "## Key Facts",
    "- Price: 100% free (no paid tier required)",
    "- Platform: Windows (portable single executable, no app installer required)",
    "- Database: PostgreSQL (Local, Staging, and Production connections)",
    "- Privacy: Local-first. PgLens never sends or stores your database data on PgLens servers.",
    "- Change Tracking: Reads trigger-captured history stored inside your own database's `jd_inspector` schema.",
    releaseLine,
    "",
    "## Core Features",
    ...FEATURES.map((f) => `- **${f.title}**: ${f.description}`),
    "",
    "## How It Works",
    ...HOW_IT_WORKS_STEPS.map((step, i) => `${i + 1}. **${step.title}**: ${step.text}`),
    "",
    "## Frequently Asked Questions",
    ...FAQS.flatMap((faq) => [`### ${faq.question}`, faq.answer, ""]),
    "## Links",
    `- [Homepage](${siteUrl}/): Interactive sample preview and product overview`,
    `- [Full LLM Context](${siteUrl}/llms-full.txt): Complete product reference`,
    `- [Release Metadata API](${siteUrl}/api/release): JSON status of the latest Windows release`,
    ...(release.available
      ? [`- [Download Windows Executable](${siteUrl}/api/download): Direct download (${release.fileName})`]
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
