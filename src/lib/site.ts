export const SITE_CONFIG = {
  name: "PgLens",
  tagline: "Every table. Every change. In focus.",
  title: "PgLens — See your PostgreSQL database, clearly",
  defaultTitle: "PgLens — PostgreSQL, in focus",
  description:
    "Explore every PostgreSQL table and instantly spot row and cell-level changes. PgLens is a free, portable Windows database inspector with local-first privacy.",
  ogDescription:
    "A clearer view of PostgreSQL. Explore tables, track changes, and switch environments with a free portable Windows app.",
  author: "PgLens",
  category: "DeveloperApplication",
  operatingSystem: "Windows",
  logoPath: "/images/pglens-lens-logo.png",
  keywords: [
    "PgLens",
    "PostgreSQL inspector",
    "PostgreSQL GUI",
    "Windows PostgreSQL client",
    "portable PostgreSQL tool",
    "PostgreSQL change tracking",
    "database diff viewer",
    "row-level change tracking",
    "cell-level change tracking",
    "jd_inspector",
    "local-first database viewer",
    "free PostgreSQL viewer",
  ],
  featureList: [
    "Highlight added rows, modified cells, and deleted records at a glance",
    "Switch cleanly between Local, Staging, and Production PostgreSQL environments",
    "Browse accessible schemas, tables, views, and columns with pinning and fast search",
    "Portable Windows executable (PgLens.exe) with no installer required",
    "Local-first privacy: database data is never sent to or stored on PgLens servers",
    "Trigger-captured change history stored inside your own PostgreSQL jd_inspector schema",
  ],
} as const;

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

export type FeatureType = "changes" | "environments" | "tables";

export const FEATURES: ReadonlyArray<{
  type: FeatureType;
  label: string;
  title: string;
  description: string;
}> = [
  {
    type: "changes",
    label: "NOTHING GETS MISSED",
    title: "Every change, in plain sight.",
    description:
      "New rows, edited cells, and deleted records — distinctly highlighted. Recent changes rise to the top, not page 47.",
  },
  {
    type: "environments",
    label: "ONE APP, EVERY ENVIRONMENT",
    title: "Local to live. Without the guesswork.",
    description:
      "Move between Local, Staging, and Production connections. Stay oriented, wherever your data lives.",
  },
  {
    type: "tables",
    label: "THE WHOLE PICTURE",
    title: "All your tables. Zero blind spots.",
    description:
      "Explore accessible schemas, tables, views, and columns. Pin your favorites and find the right table in seconds.",
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    key: "portable",
    title: "Download & open",
    text: "One portable Windows executable. No installer, no complicated app setup.",
  },
  {
    key: "environments",
    title: "Connect your database",
    text: "Add your PostgreSQL connection. Choose Local, Staging, or Production.",
  },
  {
    key: "focus",
    title: "See what’s changing",
    text: "Enable the SQL tracker, explore your tables, and bring recent changes into focus.",
  },
] as const;

export const FAQS = [
  {
    question: "Does PgLens store my database data on its servers?",
    answer:
      "No. PgLens does not send your database data to or store it on PgLens servers. Your preferences and in-memory cache stay on your own PC. Change-tracking history stays in the jd_inspector schema of your own PostgreSQL database, whether it is local, staging, or production.",
  },
  {
    question: "Is PgLens really free?",
    answer:
      "Yes. PgLens is being made publicly available for free. No paid plan is needed to explore tables and track changes.",
  },
  {
    question: "Do I need to install anything?",
    answer:
      "PgLens is a portable Windows application. Download PgLens.exe and run it — no app installer needed. PostgreSQL change tracking requires the included SQL tracker to be installed in your database.",
  },
  {
    question: "How does change tracking work?",
    answer:
      "PgLens reads trigger-captured history from the jd_inspector schema in PostgreSQL. It uses that history to highlight added rows, modified cells, and deleted records. Tracking must be enabled on the tables you want to monitor.",
  },
  {
    question: "Can I connect to more than one environment?",
    answer:
      "Yes. Manage Local, Staging, and Live/Production connections in the Connections window and switch between them inside the app.",
  },
] as const;
