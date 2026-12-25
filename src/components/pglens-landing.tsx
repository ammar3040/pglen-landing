"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, Download, Menu, Plus, ShieldCheck, X } from "lucide-react";

import { Brace, Brand, logoUrl } from "@/components/landing/Brand";
import { DatabasePreview } from "@/components/landing/DatabasePreview";
import { LensReveal } from "@/components/landing/LensReveal";
import { ScrollStatement } from "@/components/landing/ScrollStatement";
import { Showcase } from "@/components/landing/Showcase";
import { SuggestionBox } from "@/components/landing/SuggestionBox";
import { VersionHistory } from "@/components/landing/VersionHistory";
import {
  CacheIcon,
  EnvironmentIcon,
  FocusIcon,
  GithubIcon,
  LinuxGlyph,
  MacGlyph,
  PortableIcon,
  ShieldIcon,
  TablesIcon,
  WindowsGlyph,
} from "@/components/pglens-icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type {
  PlatformReleaseMap,
  PublicReleaseInfo,
  ReleaseHistoryEntry,
  ReleasePlatform,
} from "@/lib/releases";
import { FAQS, FEATURES, HOW_IT_WORKS_STEPS, SITE_CONFIG, type FeatureKey } from "@/lib/site";

const FEATURE_ICONS: Record<FeatureKey, typeof FocusIcon> = {
  focus: FocusIcon,
  environment: EnvironmentIcon,
  tables: TablesIcon,
  portable: PortableIcon,
  shield: ShieldIcon,
  cache: CacheIcon,
};

const STEP_ICONS = {
  portable: PortableIcon,
  environments: EnvironmentIcon,
  focus: FocusIcon,
} as const;

const platforms: ReadonlyArray<{
  id: ReleasePlatform;
  icon: typeof WindowsGlyph;
  name: string;
  note: string;
}> = [
  { id: "windows", icon: WindowsGlyph, name: "Windows", note: "Direct setup.exe installer (Start Menu & Search)" },
  { id: "macos", icon: MacGlyph, name: "macOS", note: "Direct .dmg app installer (Applications)" },
  { id: "linux", icon: LinuxGlyph, name: "Linux", note: "Direct .deb installer & AppImage" },
];

const ribbonWords = [
  "Added rows",
  "Edited cells",
  "Deleted records",
  "Windows",
  "macOS",
  "Linux",
  "Free",
  "Private",
];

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

function makeEmptyReleases(windowsFallback: PublicReleaseInfo = DEFAULT_RELEASE): PlatformReleaseMap {
  return {
    windows: windowsFallback,
    macos: { ...DEFAULT_RELEASE, fileName: "PgLens.dmg" },
    linux: { ...DEFAULT_RELEASE, fileName: "PgLens.AppImage" },
  };
}

const emptySubscribe = () => () => {};

const subscribeReducedMotion = (onChange: () => void) => {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

const getReducedMotionSnapshot = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

function detectUserPlatform(): ReleasePlatform | null {
  if (typeof window === "undefined") return null;
  const nav = window.navigator as Navigator & { userAgentData?: { platform?: string } };
  const raw = `${nav.userAgentData?.platform ?? ""} ${nav.platform ?? ""} ${nav.userAgent ?? ""}`.toLowerCase();
  if (/win/.test(raw)) return "windows";
  if (/mac|darwin|os x/.test(raw) && !/iphone|ipad|ipod/.test(raw)) return "macos";
  if (/linux|x11|cros/.test(raw) && !/android/.test(raw)) return "linux";
  return null;
}

type ReleaseApiPayload = PublicReleaseInfo & {
  platforms?: PlatformReleaseMap;
  history?: ReleaseHistoryEntry[];
  latestVersion?: string | null;
};

export function PgLensLanding({
  initialRelease = DEFAULT_RELEASE,
  initialReleases,
  initialHistory = [],
  initialLatestVersion = null,
}: {
  initialRelease?: PublicReleaseInfo;
  initialReleases?: PlatformReleaseMap;
  initialHistory?: ReleaseHistoryEntry[];
  initialLatestVersion?: string | null;
}) {
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [tourPaused, setTourPaused] = useState(false);
  const [releases, setReleases] = useState<PlatformReleaseMap>(
    () => initialReleases ?? makeEmptyReleases(initialRelease),
  );
  const [history, setHistory] = useState<ReleaseHistoryEntry[]>(initialHistory);
  const [catalogLatestVersion, setCatalogLatestVersion] = useState<string | null>(
    initialLatestVersion,
  );
  const [checkingRelease, setCheckingRelease] = useState(false);
  const downloadTrigger = useRef<HTMLElement | null>(null);
  const progressBar = useRef<HTMLDivElement>(null);

  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => true,
  );
  const detectedPlatform = hydrated ? detectUserPlatform() : null;
  const detectedMeta = detectedPlatform
    ? platforms.find((item) => item.id === detectedPlatform) ?? null
    : null;
  const detectedRelease = detectedPlatform ? releases[detectedPlatform] : null;
  const release = releases.windows;
  const availablePlatforms = platforms.filter(
    (platform) => releases[platform.id].available && Boolean(releases[platform.id].downloadUrl),
  );
  const singleLiveRelease =
    availablePlatforms.length === 1 && availablePlatforms[0]
      ? releases[availablePlatforms[0].id]
      : null;
  const latestVersion =
    catalogLatestVersion ??
    releases.windows.version ??
    releases.macos.version ??
    releases.linux.version ??
    null;
  const orderedDialogPlatforms = detectedPlatform
    ? [
        ...platforms.filter((item) => item.id === detectedPlatform),
        ...platforms.filter((item) => item.id !== detectedPlatform),
      ]
    : platforms;
  const canAutoplay = hydrated && !reducedMotion;
  const tourPlaying = canAutoplay && !tourPaused;

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = document.querySelectorAll<HTMLElement>(".reveal, .fan");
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
    if (!prefersReduced) {
      targets.forEach((target) => {
        target.setAttribute("data-reveal", "true");
        observer.observe(target);
      });
    }
    // Scroll-linked motion: each [data-scroll] element receives its own progress values as CSS variables.
    // --p: 0 entering the bottom of the window to 1 leaving the top; --e: 0 to 1 while entering; --o: 0 to 1 while leaving.
    const scrollTargets = prefersReduced
      ? []
      : Array.from(document.querySelectorAll<HTMLElement>("[data-scroll]"));
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    let frame = 0;
    const updateProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.current?.style.setProperty(
        "--scroll-progress",
        String(maxScroll > 0 ? window.scrollY / maxScroll : 0),
      );
      const viewport = window.innerHeight;
      const measured = scrollTargets.map((element) => element.getBoundingClientRect());
      scrollTargets.forEach((element, index) => {
        const rect = measured[index];
        if (!rect || rect.bottom < -300 || rect.top > viewport + 300) return;
        element.style.setProperty(
          "--p",
          clamp((viewport - rect.top) / (viewport + rect.height)).toFixed(4),
        );
        element.style.setProperty("--e", clamp((viewport - rect.top) / (viewport * 0.75)).toFixed(4));
        element.style.setProperty("--o", clamp(-rect.top / (rect.height * 0.7)).toFixed(4));
      });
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
      scrollTargets.forEach((element) =>
        ["--p", "--e", "--o"].forEach((name) => element.style.removeProperty(name)),
      );
    };
  }, []);

  useEffect(() => {
    if (!mobileNav) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileNav(false);
        document.querySelector<HTMLElement>(".mobile-toggle")?.focus();
      }
    };
    document.querySelector<HTMLElement>("#main-nav a")?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!(event.target as HTMLElement).closest(".nav-pill")) setMobileNav(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [mobileNav]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const applyPayload = (data: ReleaseApiPayload | null) => {
      if (!active || !data) return;
      if (data.platforms) {
        setReleases(data.platforms);
      } else {
        setReleases((prev) => ({ ...prev, windows: data }));
      }
      if (Array.isArray(data.history)) {
        setHistory(data.history);
      }
      if (data.latestVersion !== undefined) {
        setCatalogLatestVersion(data.latestVersion);
      }
    };

    fetch("/api/release", { signal: controller.signal, cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<ReleaseApiPayload>) : null))
      .then(applyPayload)
      .catch(() => {
        // Keep the existing SSR release state when refresh fails.
      })
      .finally(() => {
        if (active && downloadOpen) setCheckingRelease(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [downloadOpen]);

  const download = () => {
    downloadTrigger.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setCheckingRelease(true);
    setDownloadOpen(true);
  };
  const closeNav = () => setMobileNav(false);

  return (
    <div className="landing" data-testid={hydrated ? "landing-ready" : "landing-loading"}>
      <div className="scroll-progress" ref={progressBar} aria-hidden="true" />

      <main>
        <div className="hero-frame" data-scroll>
          <header className="nav-pill">
            <a href="#" aria-label="PgLens home">
              <Brand priority />
            </a>
            <nav
              id="main-nav"
              className={mobileNav ? "main-nav is-open" : "main-nav"}
              aria-label="Main navigation"
            >
              <a href="#features" onClick={closeNav}>
                Features
              </a>
              <a href="#tour" onClick={closeNav}>
                Tour
              </a>
              <a href="#how-it-works" onClick={closeNav}>
                How it works
              </a>
              <a href="#download" onClick={closeNav}>
                Download
              </a>
              <a href="#versions" onClick={closeNav}>
                Versions
              </a>
              <a href="#about" onClick={closeNav}>
                About
              </a>
              <a href="#suggestions" onClick={closeNav}>
                Suggest
              </a>
              <a href="#faq" onClick={closeNav}>
                FAQ
              </a>
            </nav>
            <div className="nav-actions">
              <a
                className="icon-link"
                href={SITE_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="PgLens GitHub repository"
                title="View PgLens on GitHub"
              >
                <GithubIcon size={20} />
              </a>
              <button type="button" className="btn-light btn-small" onClick={download}>
                Get PgLens <ArrowUpRight size={16} />
              </button>
              <button
                type="button"
                className="mobile-toggle"
                aria-label={mobileNav ? "Close menu" : "Open menu"}
                aria-expanded={mobileNav}
                aria-controls="main-nav"
                onClick={() => setMobileNav(!mobileNav)}
              >
                {mobileNav ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </header>

          <div className="hero-copy" id="top">
            <h1>
              <span>Every table.</span> <span>Every change.</span> <em>In focus.</em>
            </h1>
            <p>
              PgLens is a free PostgreSQL inspector for Windows, macOS and Linux that shows every
              table and highlights what just changed — rows added, cells edited, records deleted.
            </p>
            <div className="hero-actions">
              {detectedMeta && detectedRelease?.available && detectedRelease.downloadUrl ? (
                <a className="btn-light" href={detectedRelease.downloadUrl}>
                  <detectedMeta.icon size={18} />
                  Download for {detectedMeta.name}
                  {detectedRelease.version ? ` v${detectedRelease.version}` : ""}
                  <ArrowRight size={18} />
                </a>
              ) : (
                <button type="button" className="btn-light" onClick={download}>
                  <Download size={18} />
                  Download free
                  <ArrowRight size={18} />
                </button>
              )}
              <a className="btn-ghost" href="#versions">
                Version history
              </a>
            </div>
            <ul className="hero-platforms" aria-label="Available for">
              <li>
                <WindowsGlyph size={18} />
                Windows
              </li>
              <li>
                <MacGlyph size={18} />
                macOS
              </li>
              <li>
                <LinuxGlyph size={18} />
                Linux
              </li>
            </ul>
          </div>

          <div className="hero-foot">
            <p className="hero-privacy">
              <ShieldCheck size={22} />
              Your data stays with you. Nothing is stored on PgLens servers.
            </p>
            <dl className="hero-facts">
              {latestVersion ? (
                <>
                  <dt>Version</dt>
                  <dd>v{latestVersion}</dd>
                </>
              ) : null}
              <dt>Price</dt>
              <dd>Free</dd>
              <dt>Platforms</dt>
              <dd>Windows · macOS · Linux</dd>
              <dt>Data</dt>
              <dd>Never on PgLens servers</dd>
            </dl>
          </div>
        </div>

        <section className="preview-section container" aria-label="Interactive product preview">
          <div className="preview-tilt" data-scroll>
            <DatabasePreview />
          </div>
          <p className="preview-note">
            <i />
            Try it: switch environments, tables and views
            <i />
          </p>
        </section>

        <div className="ribbons" data-scroll aria-hidden="true">
          {["a", "b"].map((band) => (
            <div className={`ribbon ribbon-${band}`} key={band}>
              <div>
                {[0, 1, 2].flatMap((copy) =>
                  ribbonWords.map((word) => <span key={`${copy}-${word}`}>{word}</span>),
                )}
              </div>
            </div>
          ))}
        </div>

        <section className="section container" id="features" aria-labelledby="features-title">
          <div className="split-heading reveal">
            <Brace>What is PgLens</Brace>
            <h2 id="features-title">Your database shouldn’t feel like a black box.</h2>
            <p>
              PgLens opens your PostgreSQL database and shows what is inside and what recently
              changed, all in one view.
            </p>
          </div>
          <div className="fan">
            {FEATURES.map((feature, index) => {
              const Icon = FEATURE_ICONS[feature.key];
              return (
                <article className="fan-card" key={feature.title}>
                  <span className="fan-index" aria-hidden="true">
                    0{index + 1}
                  </span>
                  <div className="fan-icon">
                    <Icon size={52} />
                  </div>
                  <div className="fan-text">
                    <h3>{feature.title}</h3>
                    <p>{feature.text}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="statement container" id="tour" aria-label="Product tour">
          <ScrollStatement lines={["When your data changes,", "you should see it."]} />
          <div className="statement-foot reveal">
            <p>
              Take the tour: three views of PgLens, each with three tabs. Pick a tab to look
              closer.
            </p>
          </div>
        </section>

        <Showcase
          playing={tourPlaying}
          canAutoplay={canAutoplay}
          onManual={() => setTourPaused(true)}
          onToggle={() => setTourPaused((value) => !value)}
        />

        <section className="section container" id="lens" aria-labelledby="lens-title">
          <div className="split-heading reveal">
            <Brace>The lens</Brace>
            <h2 id="lens-title">Same table. Now look through PgLens.</h2>
            <p>
              A plain table hides what happened to it. Keep scrolling and the lens opens over the
              same rows, with every added, edited and deleted record in focus.
            </p>
          </div>
          <LensReveal />
        </section>

        <section className="section container" id="how-it-works" aria-labelledby="how-title">
          <div className="split-heading reveal">
            <Brace>How it works</Brace>
            <h2 id="how-title">Three steps from download to clarity.</h2>
            <p>
              Free on every platform. One included SQL script turns on change tracking for the
              tables you choose.
            </p>
          </div>
          <div className="cells reveal">
            {HOW_IT_WORKS_STEPS.map((step, index) => {
              const Icon = STEP_ICONS[step.key];
              return (
                <div className="cell" key={step.title}>
                  <div className="cell-top">
                    <span>0{index + 1}</span>
                    <Icon size={44} />
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="container">
          <section className="impact reveal" data-scroll aria-labelledby="privacy-title">
            <div className="impact-copy">
              <Brace>Privacy</Brace>
              <h2 id="privacy-title">
                Your data.
                <br />
                Your database.
              </h2>
              <p>
                Preferences and cache stay on your computer. Change history stays inside your own
                PostgreSQL database. Nothing is stored on PgLens servers.
              </p>
            </div>
            <div>
              <div className="impact-big">0</div>
              <span>bytes of your database stored on PgLens servers</span>
              <div className="impact-stats">
                <div>
                  <strong>Free</strong>
                  <span>no paid plan</span>
                </div>
                <div>
                  <strong>3</strong>
                  <span>platforms</span>
                </div>
                <div>
                  <strong>Yours</strong>
                  <span>history in your database</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <section className="section container" id="download" aria-labelledby="download-title">
          <div className="split-heading reveal">
            <Brace>Free download</Brace>
            <h2 id="download-title">One app. Three platforms. Free on all of them.</h2>
            <p>
              Pick your platform. PgLens is free on each
              {availablePlatforms.length === 3
                ? ", and Windows, macOS and Linux builds are ready to download."
                : availablePlatforms.length > 0
                  ? `, and ${availablePlatforms.map((p) => p.name).join(" & ")} ${
                      availablePlatforms.length === 1 ? "is" : "are"
                    } ready to download.`
                  : ", and download links are coming soon."}
            </p>
          </div>
          <div className="arches" data-scroll>
            {platforms.map((platform, index) => {
              const info = releases[platform.id];
              const isLive = info.available && Boolean(info.downloadUrl);
              const size = formatFileSize(info.fileSizeBytes);
              const isDetected = detectedPlatform === platform.id;
              return (
                <article
                  className={`arch${isDetected ? " is-detected" : ""}`}
                  key={platform.name}
                  style={{ "--i": index } as CSSProperties}
                >
                  {isDetected ? <span className="arch-detected">Detected for you</span> : null}
                  <div className="arch-glyph">
                    <platform.icon size={54} />
                  </div>
                  <h3>{platform.name}</h3>
                  <p>
                    {platform.note}
                    {isLive && (info.version || size)
                      ? ` · ${[info.version ? `v${info.version}` : null, size].filter(Boolean).join(" · ")}`
                      : ""}
                  </p>
                  {isLive && info.downloadUrl ? (
                    <a className="btn-light btn-small" href={info.downloadUrl}>
                      Download {info.fileName}
                      <Download size={16} />
                    </a>
                  ) : (
                    <button type="button" className="btn-light btn-small" onClick={download}>
                      Get for {platform.name}
                      <ArrowUpRight size={16} />
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <VersionHistory history={history} detectedPlatform={detectedPlatform} />

        <section className="section container" id="about" aria-labelledby="about-title">
          <div className="split-heading reveal">
            <Brace>About PgLens</Brace>
            <h2 id="about-title">Built to be clear, private, and free.</h2>
            <p>
              PgLens is a desktop PostgreSQL change &amp; diff inspector designed for developers and
              DBAs who want immediate visibility into what changed — without giving up security or
              paying for a seat.
            </p>
          </div>
          <div className="cells reveal">
            <div className="cell">
              <div className="cell-top">
                <span>01</span>
                <FocusIcon size={40} />
              </div>
              <h3>About the platform</h3>
              <p>
                Connect Local, Staging, and Production databases in one sandboxed app for Windows,
                macOS, and Linux. Spot added rows, manual SQL edits, sync writes, API updates, and
                deleted records with exact before/after cell diffs and a cross-table timeline.
              </p>
            </div>
            <div className="cell">
              <div className="cell-top">
                <span>02</span>
                <ShieldIcon size={40} />
              </div>
              <h3>Security first</h3>
              <p>
                Browsing runs in read-only PostgreSQL transactions. Credentials, pins, and cache
                stay strictly on your computer — 0 bytes touch PgLens servers. Optional triggers
                live solely inside an isolated <code>jd_inspector</code> schema (zero extra app
                tables), redact secret columns automatically, and uninstall cleanly anytime.
              </p>
            </div>
            <div className="cell">
              <div className="cell-top">
                <span>03</span>
                <PortableIcon size={40} />
              </div>
              <h3>100% free right now</h3>
              <p>
                PgLens is completely free on Windows (direct setup.exe), macOS (.dmg), and Linux
                (.deb &amp; AppImage) — no paid tier, no login, and no credit card. When a new
                version ships, the app notifies you and links straight to your OS download.
              </p>
            </div>
          </div>
        </section>

        <SuggestionBox
          detectedPlatform={detectedPlatform}
          latestVersion={latestVersion}
        />

        <section className="faq-section section container" id="faq" aria-labelledby="faq-title">
          <div className="faq-intro reveal">
            <Brace>Questions</Brace>
            <h2 id="faq-title">A little more clarity.</h2>
            <p>The things you might be wondering before you download.</p>
          </div>
          <div className="faq-list reveal">
            {FAQS.map((faq) => (
              <details key={faq.question}>
                <summary>
                  {faq.question}
                  <Plus size={20} />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="finale reveal" data-scroll aria-labelledby="finale-title">
          <div className="finale-logo">
            <Image src={logoUrl} alt="PgLens logo" width={72} height={77} loading="lazy" unoptimized />
          </div>
          <Brace>Free download</Brace>
          <h2 id="finale-title">See what you’ve been missing.</h2>
          <p>
            Less time searching. More time building. Get a clearer view of PostgreSQL with PgLens.
          </p>
          <button type="button" className="btn-light" onClick={download}>
            <Download size={18} />
            Download PgLens for free
            <ArrowRight size={18} />
          </button>
          <span className="finale-note">
            Windows · macOS · Linux{latestVersion ? ` · v${latestVersion}` : ""} · Completely free
          </span>
          <div className="finale-ghost" data-scroll aria-hidden="true">
            <span>&gt;</span> PgLens
          </div>
        </section>
      </main>

      <footer className="site-footer container">
        <a href="#" aria-label="PgLens home">
          <Brand />
        </a>
        <span>A clearer lens on your database.</span>
        <span>Made for developers. Free for everyone.</span>
        <a
          className="footer-github"
          href={SITE_CONFIG.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="PgLens GitHub repository"
        >
          <GithubIcon size={17} />
          <span>GitHub</span>
        </a>
        <a href="#">Back to top ↑</a>
      </footer>

      <Dialog open={downloadOpen} onOpenChange={setDownloadOpen}>
        <DialogContent
          className="download-dialog"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            downloadTrigger.current?.focus();
          }}
        >
          <div className="dialog-icon">
            <Download size={24} />
          </div>
          <DialogTitle>
            PgLens downloads{latestVersion ? ` · v${latestVersion}` : ""}
          </DialogTitle>
          <DialogDescription>
            {availablePlatforms.length > 0
              ? release.releaseNotes ||
                releases.macos.releaseNotes ||
                releases.linux.releaseNotes ||
                "Choose your platform below to download the latest free PgLens build."
              : "The free release is coming soon. Public download links haven’t been added yet — check back shortly."}
          </DialogDescription>
          <div className="download-details">
            {orderedDialogPlatforms.map((platform) => {
              const info = releases[platform.id];
              const isLive = info.available && Boolean(info.downloadUrl);
              const size = formatFileSize(info.fileSizeBytes);
              const isDetected = detectedPlatform === platform.id;
              const statusText = isLive
                ? `${info.version ? `v${info.version} · ` : ""}Ready${size ? ` · ${size}` : ""}`
                : "Free · coming soon";

              if (isLive && info.downloadUrl) {
                return (
                  <div className="download-row-wrap" key={platform.name}>
                    <a
                      className={`download-row is-ready${isDetected ? " is-detected" : ""}`}
                      href={info.downloadUrl}
                      onClick={() => setDownloadOpen(false)}
                    >
                      <platform.icon size={20} />
                      <span>
                        <span>
                          {platform.name}
                          {isDetected ? <b className="os-tag">Your OS</b> : null}
                        </span>
                        <small>{info.fileName}</small>
                      </span>
                      <em>{statusText}</em>
                      <Download size={16} />
                    </a>
                    {info.sha256 ? (
                      <div className="rounded-md border border-border bg-background px-2.5 py-2 font-mono text-[10px] break-all text-muted-foreground">
                        SHA-256: {info.sha256}
                      </div>
                    ) : null}
                  </div>
                );
              }

              return (
                <span key={platform.name}>
                  <platform.icon size={20} />
                  {platform.name}
                  {isDetected ? <b className="os-tag">Your OS</b> : null}
                  <em>{statusText}</em>
                </span>
              );
            })}
          </div>
          {singleLiveRelease && singleLiveRelease.downloadUrl ? (
            <a
              className="btn-light"
              href={singleLiveRelease.downloadUrl}
              onClick={() => setDownloadOpen(false)}
            >
              <Download size={16} />
              Download {singleLiveRelease.fileName}
              <ArrowRight size={16} />
            </a>
          ) : (
            <button
              type="button"
              className="btn-light"
              onClick={() => setDownloadOpen(false)}
            >
              {checkingRelease
                ? "Checking release..."
                : availablePlatforms.length > 0
                  ? "Done"
                  : "Got it"}
              <ArrowRight size={16} />
            </button>
          )}
          <a
            className="dialog-github-link"
            href="#versions"
            onClick={() => setDownloadOpen(false)}
          >
            <span>Browse all versions &amp; history</span>
            <ArrowRight size={14} />
          </a>
          <a
            className="dialog-github-link"
            href={SITE_CONFIG.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <GithubIcon size={15} />
            <span>View source &amp; releases on GitHub</span>
            <ArrowUpRight size={14} />
          </a>
        </DialogContent>
      </Dialog>
    </div>
  );
}
