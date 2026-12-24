export const SITE_CONFIG = {
  name: "PgLens",
  tagline: "Every table. Every change. In focus.",
  title: "PgLens — See your PostgreSQL database, clearly",
  defaultTitle: "PgLens — PostgreSQL, in focus",
  description:
    "Explore every PostgreSQL table and see recent row and cell changes. PgLens is a free database inspector for Windows, macOS and Linux.",
  ogDescription:
    "A clearer view of PostgreSQL. Explore tables, track changes, and switch environments with a free app for Windows, macOS and Linux.",
  author: "PgLens",
  category: "DeveloperApplication",
  operatingSystem: "Windows, macOS, Linux",
  logoPath: "/images/pglens-pg-icon.svg",
  githubUrl: "https://github.com/ammar3040/pglen",
  keywords: [
    "PgLens",
    "PostgreSQL inspector",
    "PostgreSQL GUI",
    "Windows PostgreSQL client",
    "macOS PostgreSQL client",
    "Linux PostgreSQL client",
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
    "Added rows, edited cells and deleted records, each highlighted in its own color",
    "Local, Staging and Production connections in one app, one click apart",
    "Schemas, tables, views and columns you can access, with pins for your favorites",
    "Free for Windows, macOS and Linux — portable PgLens.exe on Windows with no app installer",
    "Private by design: your database data is not sent to or stored on PgLens servers",
    "Cached on your computer for speed, with your own font and colors for the workspace",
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

export type FeatureKey = "focus" | "environment" | "tables" | "portable" | "shield" | "cache";

export const FEATURES: ReadonlyArray<{
  key: FeatureKey;
  title: string;
  text: string;
}> = [
  {
    key: "focus",
    title: "Change tracking",
    text: "Added rows, edited cells and deleted records, each highlighted in its own color.",
  },
  {
    key: "environment",
    title: "Every environment",
    text: "Local, Staging and Production connections in one app, one click apart.",
  },
  {
    key: "tables",
    title: "All your tables",
    text: "Schemas, tables, views and columns you can access, with pins for your favorites.",
  },
  {
    key: "portable",
    title: "Runs where you work",
    text: "Free for Windows, macOS and Linux. On Windows it is a single portable file.",
  },
  {
    key: "shield",
    title: "Private by design",
    text: "Your database data is not stored on PgLens servers.",
  },
  {
    key: "cache",
    title: "Fast and yours",
    text: "Cached on your computer for speed, with your own font and colors for the workspace.",
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    key: "portable",
    title: "Download & open",
    text: "Get the free app for Windows, macOS or Linux and open it.",
  },
  {
    key: "environments",
    title: "Connect your database",
    text: "Add your PostgreSQL connection and label it Local, Staging or Production.",
  },
  {
    key: "focus",
    title: "See what’s changing",
    text: "Run the included SQL tracker on the tables you care about, and their recent changes come into focus.",
  },
] as const;

export const FAQS = [
  {
    question: "Does PgLens store my database data on its servers?",
    answer:
      "No. PgLens does not send your database data to or store it on PgLens servers. Your preferences and cache stay on your own computer. Change-tracking history stays in jd_inspector, a schema the tracker adds to your own PostgreSQL database, whether it is local, staging, or production.",
  },
  {
    question: "Is PgLens really free, and where does it run?",
    answer:
      "Yes. PgLens is free on Windows, macOS and Linux. No paid plan is needed to explore tables and track changes.",
  },
  {
    question: "Do I need to install anything?",
    answer:
      "On Windows, PgLens is a portable PgLens.exe with no app installer. macOS and Linux builds are also free. Change tracking requires installing the included SQL tracker in your database.",
  },
  {
    question: "How does change tracking work?",
    answer:
      "PgLens reads trigger-captured history from the jd_inspector schema in PostgreSQL. It uses that history to highlight added rows, modified cells, and deleted records. Tracking must be enabled on the tables you want to monitor.",
  },
  {
    question: "Can I connect to more than one environment?",
    answer:
      "Yes. Manage Local, Staging, and Production (live) connections in the Connections window and switch between them inside the app.",
  },
] as const;
