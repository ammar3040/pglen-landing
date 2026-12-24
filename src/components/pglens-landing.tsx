"use client";

import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Database,
  Download,
  Menu,
  Monitor,
  MoreHorizontal,
  Pin,
  Play,
  Search,
  Settings2,
  ShieldCheck,
  Table2,
  Terminal,
  X,
  Zap,
} from "lucide-react";

import { EnvironmentIcon, FocusIcon, PortableIcon, TablesIcon } from "@/components/pglens-icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { PublicReleaseInfo } from "@/lib/releases";
import { FAQS, FEATURES, HOW_IT_WORKS_STEPS, SITE_CONFIG, type FeatureType } from "@/lib/site";

const tables = ["users", "orders", "products", "payments", "sessions"];
const demoRows = [
  {
    id: "1028",
    name: "Olivia Rhye",
    email: "olivia@acme.dev",
    role: "admin",
    status: "active",
    date: "2026-12-24 10:42:08",
    change: "added",
  },
  {
    id: "1027",
    name: "Phoenix Baker",
    email: "phoenix@acme.dev",
    role: "editor",
    status: "active",
    date: "2026-12-24 10:41:52",
    change: "modified",
  },
  {
    id: "1026",
    name: "Lana Steiner",
    email: "lana@acme.dev",
    role: "viewer",
    status: "inactive",
    date: "2026-12-24 10:40:16",
    change: "deleted",
  },
  {
    id: "1025",
    name: "Demi Wilkinson",
    email: "demi@acme.dev",
    role: "editor",
    status: "active",
    date: "2026-12-24 10:38:24",
    change: "none",
  },
  {
    id: "1024",
    name: "Drew Cano",
    email: "drew@acme.dev",
    role: "viewer",
    status: "active",
    date: "2026-12-24 10:36:11",
    change: "none",
  },
  {
    id: "1023",
    name: "Natali Craig",
    email: "natali@acme.dev",
    role: "admin",
    status: "active",
    date: "2026-12-24 10:32:47",
    change: "none",
  },
];

const FEATURE_ICONS: Record<FeatureType, typeof FocusIcon> = {
  changes: FocusIcon,
  environments: EnvironmentIcon,
  tables: TablesIcon,
};

const STEP_ICONS = {
  portable: PortableIcon,
  environments: EnvironmentIcon,
  focus: FocusIcon,
} as const;

const DEFAULT_RELEASE: PublicReleaseInfo = {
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

const emptySubscribe = () => () => {};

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

function Brand({ priority = false }: { priority?: boolean }) {
  return (
    <span className="brand">
      <span className="brand-mark">
        <Image src={SITE_CONFIG.logoPath} alt="" width={32} height={32} priority={priority} />
      </span>
      <span className="brand-name">
        Pg<span>Lens</span>
      </span>
    </span>
  );
}

function WindowsIcon() {
  return (
    <span className="windows-icon" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

function DatabasePreview() {
  const [environment, setEnvironment] = useState("Local");
  const [table, setTable] = useState("users");
  const [view, setView] = useState("All rows");
  const [query, setQuery] = useState("");
  const rows = demoRows.filter(
    (row) =>
      (view !== "Recent changes" || row.change !== "none") &&
      `${row.name} ${row.email} ${row.id}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="preview-shell" id="product-preview" aria-label="Interactive PgLens sample preview">
      <div className="window-bar">
        <span className="window-dots">
          <i />
          <i />
          <i />
        </span>
        <span>
          <Database size={12} /> PgLens{" "}
          <span className="window-subtitle">— PostgreSQL Inspector</span>
        </span>
        <span className="window-controls">− &nbsp; □ &nbsp; ×</span>
      </div>
      <div className="app-toolbar">
        <Brand />
        <span className="app-divider" />
        <div className="environment-tabs">
          {["Local", "Staging", "Production"].map((env) => (
            <button
              key={env}
              type="button"
              onClick={() => setEnvironment(env)}
              className={environment === env ? "selected" : ""}
            >
              <span className={`env-dot ${env.toLowerCase()}`} />
              {env}
            </button>
          ))}
        </div>
        <span className="connected">
          <span className="status-dot" /> Connected
        </span>
        <Settings2 size={15} />
      </div>
      <div className="app-body">
        <aside className="app-sidebar">
          <div className="database-label">
            <Database size={13} />{" "}
            {environment === "Local"
              ? "acme_local"
              : environment === "Staging"
                ? "acme_staging"
                : "acme_production"}
            <ChevronDown size={12} />
          </div>
          <div className="sidebar-search">
            <Search size={12} />
            <span>Find a table...</span>
            <kbd>/</kbd>
          </div>
          <div className="sidebar-caption">
            <Pin size={10} /> PINNED
          </div>
          <button type="button" className="table-link" onClick={() => setTable("users")}>
            <Table2 size={13} />
            users
            <span className="tiny-dot" />
          </button>
          <div className="schema-label">
            <ChevronDown size={11} /> public <span>5 tables</span>
          </div>
          {tables.map((name) => (
            <button
              key={name}
              type="button"
              className={`table-link ${table === name ? "active" : ""}`}
              onClick={() => setTable(name)}
            >
              <Table2 size={13} />
              {name}
              {name === "users" && <span className="table-count">3</span>}
            </button>
          ))}
          <div className="schema-label">
            <ChevronRight size={11} /> auth <span>2 tables</span>
          </div>
          <div className="schema-label">
            <ChevronRight size={11} /> jd_inspector <span>3 tables</span>
          </div>
          <div className="sidebar-bottom">
            <span className="status-dot" /> Tracking enabled <ShieldCheck size={12} />
          </div>
        </aside>
        <div className="table-pane">
          <div className="table-heading">
            <span>
              <span className="text-muted-foreground">public</span> <ChevronRight size={12} />
              <Table2 size={14} />
              <strong>{table}</strong>
              <span className="row-count">{table === "users" ? "1,028" : "256"} rows</span>
            </span>
            <span className="pin-label">
              <Pin size={12} />
              Pinned <MoreHorizontal size={16} />
            </span>
          </div>
          <div className="table-tools">
            <div className="view-tabs">
              {["All rows", "Recent changes"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setView(tab)}
                  className={view === tab ? "active" : ""}
                >
                  {tab}
                  {tab === "Recent changes" && <span>3</span>}
                </button>
              ))}
            </div>
            <label className="table-search">
              <Search size={12} />
              <input
                aria-label="Search demo rows"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter rows..."
              />
              <kbd>⌘ K</kbd>
            </label>
            <span className="columns-label">
              <Settings2 size={12} /> 6/6 cols
            </span>
          </div>
          <div className="grid-scroll">
            <table className="data-grid">
              <thead>
                <tr>
                  <th className="row-number">#</th>
                  <th>
                    <span className="key-icon">⌑</span> id <small>int4</small>
                  </th>
                  <th>
                    name <small>varchar</small>
                  </th>
                  <th>
                    email <small>varchar</small>
                  </th>
                  <th>
                    role <small>varchar</small>
                  </th>
                  <th>
                    status <small>varchar</small>
                  </th>
                  <th>
                    created_at <small>timestamp</small>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.id} className={`row-${row.change}`}>
                    <td className="row-number">{index + 1}</td>
                    <td>{row.id}</td>
                    <td>{table === "users" ? row.name : `${table.slice(0, -1)}_${row.id}`}</td>
                    <td>{row.email}</td>
                    <td className={row.change === "modified" ? "cell-modified" : ""}>
                      {row.role}
                      {row.change === "modified" && <span className="cell-change-dot" />}
                    </td>
                    <td>
                      <span className={`cell-status ${row.status}`}>{row.status}</span>
                    </td>
                    <td>{row.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className="empty-demo">No matching demo rows.</p>}
          </div>
          <div className="grid-footer">
            <span>
              Showing {rows.length} of {table === "users" ? "1,028" : "256"} rows
            </span>
            <span>
              <span className="status-dot" /> Live tracking <span className="footer-divider">|</span>{" "}
              <Zap size={10} /> Cached on your PC
            </span>
          </div>
          <div className="change-legend">
            <span>
              <i className="legend-added" />
              Added row
            </span>
            <span>
              <i className="legend-modified" />
              Modified cell
            </span>
            <span>
              <i className="legend-deleted" />
              Deleted row
            </span>
            <span>
              <i className="legend-unchanged" />
              Unchanged
            </span>
            <span className="demo-label">Interactive preview · sample data</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PgLensLanding({
  initialRelease = DEFAULT_RELEASE,
}: {
  initialRelease?: PublicReleaseInfo;
}) {
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [release, setRelease] = useState<PublicReleaseInfo>(initialRelease);
  const [checkingRelease, setCheckingRelease] = useState(false);
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const targets = document.querySelectorAll<HTMLElement>(
      ".section-heading, .feature-card, .step, .faq-section > div, .final-cta, .trust-strip",
    );
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-revealed", "true");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    if (!reducedMotion.matches) {
      targets.forEach((target) => {
        target.setAttribute("data-reveal", "true");
        observer.observe(target);
      });
    }
    let frame = 0;
    const updateProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty(
        "--scroll-progress",
        String(maxScroll > 0 ? window.scrollY / maxScroll : 0),
      );
      frame = 0;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.cancelAnimationFrame(frame);
      targets.forEach((target) => target.removeAttribute("data-reveal"));
    };
  }, []);

  useEffect(() => {
    if (!downloadOpen) return;
    let active = true;
    const controller = new AbortController();
    fetch("/api/release", { signal: controller.signal, cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<PublicReleaseInfo>) : null))
      .then((data) => {
        if (active && data) setRelease(data);
      })
      .catch(() => {
        // Keep the existing SSR release state when the refresh fails.
      })
      .finally(() => {
        if (active) setCheckingRelease(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [downloadOpen]);

  const download = () => {
    setCheckingRelease(true);
    setDownloadOpen(true);
  };

  const sizeLabel = formatFileSize(release.fileSizeBytes);

  return (
    <div className="landing" data-testid={hydrated ? "landing-ready" : "landing-loading"}>
      <div className="scroll-progress" aria-hidden="true" />
      <header className="site-header container">
        <a href="#" aria-label="PgLens home">
          <Brand priority />
        </a>
        <nav
          className={mobileNav ? "main-nav is-open" : "main-nav"}
          aria-label="Main navigation"
        >
          <a href="#features" onClick={() => setMobileNav(false)}>
            Features
          </a>
          <a href="#how-it-works" onClick={() => setMobileNav(false)}>
            How it works
          </a>
          <a href="#faq" onClick={() => setMobileNav(false)}>
            FAQ
          </a>
        </nav>
        <button type="button" className="nav-download" onClick={download}>
          Get PgLens <ArrowUpRight size={15} />
        </button>
        <button
          type="button"
          className="mobile-toggle"
          aria-label={mobileNav ? "Close menu" : "Open menu"}
          onClick={() => setMobileNav(!mobileNav)}
        >
          {mobileNav ? <X /> : <Menu />}
        </button>
      </header>
      <main>
        <section className="hero container" aria-labelledby="hero-heading">
          <div className="hero-orbit" aria-hidden="true" />
          <div className="release-pill">
            <span className="status-dot" />A clearer view of PostgreSQL
            <span className="pill-divider" />
            Free, always
            <ArrowUpRight size={12} />
          </div>
          <h1 id="hero-heading">
            Every table. Every change.
            <br />
            <span>In focus.</span>
          </h1>
          <p className="hero-description">
            Meet PgLens. Your PostgreSQL database, finally easy to see.
            <br className="desktop-break" /> Explore every table, spot changes instantly, and stay
            in control.
          </p>
          <div className="hero-actions">
            <button type="button" className="button-primary" onClick={download}>
              <WindowsIcon />
              Download for Windows
              <ArrowRight size={16} />
            </button>
            <a className="button-secondary" href="#product-preview">
              <Play size={14} />
              See it in action
            </a>
          </div>
          <div className="hero-meta">
            <span>
              <Check size={12} />
              100% free
            </span>
            <i />
            <span>
              <Check size={12} />
              No installation
            </span>
            <i />
            <span>
              <Check size={12} />
              Runs on your PC
            </span>
          </div>
          <p className="mx-auto mt-5 max-w-lg text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck size={14} className="mr-1.5 inline text-primary" />
            Your data stays with you. Nothing is stored on PgLens servers.
          </p>
          <DatabasePreview />
          <div className="preview-caption">
            <span className="caption-line" />
            <span>A little clarity goes a long way.</span>
            <span className="caption-line" />
          </div>
          <a className="scroll-cue" href="#features">
            <span>EXPLORE THE DIFFERENCE</span>
            <ChevronDown size={16} />
          </a>
        </section>
        <div className="trust-strip container">
          <span>BUILT FOR YOUR STACK</span>
          <div>
            <Database size={21} />
            PostgreSQL
          </div>
          <div>
            <Monitor size={21} />
            Windows
          </div>
          <div>
            <Terminal size={20} />
            Developer-friendly
          </div>
          <div>
            <ShieldCheck size={20} />
            Local-first
          </div>
        </div>
        <section className="features-section container" id="features" aria-labelledby="features-heading">
          <div className="section-heading">
            <span className="eyebrow">
              <span />
              LESS DIGGING. MORE UNDERSTANDING.
            </span>
            <h2 id="features-heading">
              Your database shouldn’t
              <br />
              feel like a black box.
            </h2>
            <p>
              Everything you need to see what’s happening.
              <br />
              Nothing standing between you and your data.
            </p>
          </div>
          <div className="feature-grid">
            {FEATURES.map((feature) => {
              const Icon = FEATURE_ICONS[feature.type];
              return (
                <article className="feature-card" key={feature.type}>
                  <div className="feature-icon">
                    <Icon size={43} />
                  </div>
                  <span className="feature-label">{feature.label}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                  <div className={`feature-visual visual-${feature.type}`}>
                    {feature.type === "changes" ? (
                      <>
                        <div>
                          <span className="status-dot" />
                          Added row<span>+ new record</span>
                        </div>
                        <div>
                          <i className="legend-modified" />
                          Modified cell
                          <span>
                            viewer <ArrowRight size={10} /> <b>admin</b>
                          </span>
                        </div>
                        <div>
                          <i className="legend-deleted" />
                          Deleted row<span className="deleted-text">old record</span>
                        </div>
                      </>
                    ) : feature.type === "environments" ? (
                      <>
                        <div className="environment-path">
                          <span className="status-dot" />
                          Local
                          <ChevronRight size={13} />
                          <span className="env-dot staging" />
                          Staging
                          <ChevronRight size={13} />
                          <span className="env-dot production" />
                          Live
                        </div>
                        <div className="connection-line">
                          <Database size={14} />
                          <span>acme_local</span>
                          <span className="connection-tag">Connected</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="mini-schema">
                          <ChevronDown size={12} />
                          <Database size={13} />
                          public<span>5 tables</span>
                        </div>
                        <div>
                          <Table2 size={12} />
                          users
                          <Pin size={11} />
                        </div>
                        <div>
                          <Table2 size={12} />
                          orders<span className="mini-badge">2 changes</span>
                        </div>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <div className="feature-bottom">
            <span>
              <Zap size={17} />
              Fast by design. Cached on your PC.
            </span>
            <span>
              <Settings2 size={17} />
              Your font. Your colors. Your workspace.
            </span>
            <span>
              <ShieldCheck size={17} />
              Your data. Your PC. Never our servers.
            </span>
          </div>
        </section>
        <section className="how-section container" id="how-it-works" aria-labelledby="how-heading">
          <div className="section-heading">
            <span className="eyebrow">
              <span />
              FROM CONNECTION TO CLARITY
            </span>
            <h2 id="how-heading">Three steps. A whole new perspective.</h2>
            <p>No complicated setup. Just you and your data.</p>
          </div>
          <div className="steps">
            {HOW_IT_WORKS_STEPS.map((step, index) => {
              const Icon = STEP_ICONS[step.key];
              return (
                <div className="step" key={step.title}>
                  <div className="step-top">
                    <span>0{index + 1}</span>
                    <Icon size={35} />
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              );
            })}
          </div>
        </section>
        <section className="faq-section container" id="faq" aria-labelledby="faq-heading">
          <div>
            <span className="eyebrow">
              <span />
              GOOD QUESTIONS
            </span>
            <h2 id="faq-heading">A little more clarity.</h2>
            <p>The things you might be wondering.</p>
          </div>
          <div className="faq-list">
            {FAQS.map((faq) => (
              <details key={faq.question}>
                <summary>
                  {faq.question}
                  <ChevronDown size={16} />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="final-cta container" aria-labelledby="cta-heading">
          <div className="cta-icon">
            <Image
              src={SITE_CONFIG.logoPath}
              alt="PgLens logo"
              width={48}
              height={48}
              loading="lazy"
            />
          </div>
          <span className="eyebrow">YOUR DATA. A CLEARER PERSPECTIVE.</span>
          <h2 id="cta-heading">See what you’ve been missing.</h2>
          <p>
            Less time searching. More time building.
            <br />
            Get a better view of PostgreSQL with PgLens.
          </p>
          <button type="button" className="button-primary" onClick={download}>
            <WindowsIcon />
            Download PgLens for free
            <ArrowRight size={16} />
          </button>
          <span className="cta-note">For Windows · Portable executable · Completely free</span>
        </section>
      </main>
      <footer className="site-footer container">
        <a href="#" aria-label="PgLens home">
          <Brand />
        </a>
        <span>A clearer lens on your database.</span>
        <span>Made for developers. Free for everyone.</span>
        <a href="#">Back to top ↑</a>
      </footer>
      <Dialog open={downloadOpen} onOpenChange={setDownloadOpen}>
        <DialogContent className="download-dialog">
          <div className="dialog-icon">
            <Download size={24} />
          </div>
          <DialogTitle>
            PgLens for Windows{release.version ? ` v${release.version}` : ""}
          </DialogTitle>
          <DialogDescription>
            {release.available
              ? release.releaseNotes ||
                `Your free portable executable (${release.fileName}) is ready to download.`
              : "The free portable release is coming soon. A public download link hasn’t been added yet — check back for PgLens.exe."}
          </DialogDescription>
          <div className="download-details">
            <span>
              <Check size={15} />
              Free to use
            </span>
            <span>
              <Check size={15} />
              Portable Windows app
            </span>
            <span>
              <Check size={15} />
              {sizeLabel ? `No installer needed · ${sizeLabel}` : "No installer needed"}
            </span>
            {release.available && release.sha256 ? (
              <div className="rounded-md border border-border bg-card px-2.5 py-2 font-mono text-[10px] break-all text-muted-foreground">
                SHA-256: {release.sha256}
              </div>
            ) : null}
          </div>
          {release.available && release.downloadUrl ? (
            <a
              className="button-primary"
              href={release.downloadUrl}
              onClick={() => setDownloadOpen(false)}
            >
              <Download size={15} />
              Download {release.fileName}
              <ArrowRight size={15} />
            </a>
          ) : (
            <button
              type="button"
              className="button-primary"
              onClick={() => setDownloadOpen(false)}
            >
              {checkingRelease ? "Checking release..." : "Got it"}
              <ArrowRight size={15} />
            </button>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
