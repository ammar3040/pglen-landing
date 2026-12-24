"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ChevronDown, ChevronRight, Database, Pause, Pin, Play, Search, Table2 } from "lucide-react";

type PanelId = "track" | "switch" | "explore";
type ShowTab = { id: string; title: string; text: string };
type ShowPanelData = {
  id: PanelId;
  tone: "mint" | "silver" | "lavender";
  title: string;
  lead: string;
  tabs: [ShowTab, ShowTab, ShowTab];
};

const panels: ShowPanelData[] = [
  {
    id: "track",
    tone: "mint",
    title: "Track",
    lead: "Every insert, edit and delete on the tables you track, each highlighted in its own color.",
    tabs: [
      {
        id: "added",
        title: "New rows",
        text: "Fresh records are marked in green and rise to the top, so you never scroll to find them.",
      },
      {
        id: "modified",
        title: "Edited cells",
        text: "The exact cell that changed is highlighted, with the row it belongs to.",
      },
      {
        id: "deleted",
        title: "Deleted records",
        text: "Removed rows stay visible in the history, struck through instead of silently gone.",
      },
    ],
  },
  {
    id: "switch",
    tone: "silver",
    title: "Switch",
    lead: "Keep Local, Staging and Production side by side, and always know which one you are looking at.",
    tabs: [
      {
        id: "local",
        title: "Local",
        text: "Inspect the database on your own machine while you build.",
      },
      {
        id: "staging",
        title: "Staging",
        text: "Check what a release changed before it reaches real users.",
      },
      {
        id: "production",
        title: "Production",
        text: "Look at live data with the environment clearly labelled.",
      },
    ],
  },
  {
    id: "explore",
    tone: "lavender",
    title: "Explore",
    lead: "Schemas, tables, views and columns, laid out so the right table is seconds away.",
    tabs: [
      {
        id: "schemas",
        title: "Schemas & tables",
        text: "Browse every schema you can access and open any table in one click.",
      },
      {
        id: "pinned",
        title: "Pinned tables",
        text: "Keep the tables you open every day at the top of the list.",
      },
      {
        id: "search",
        title: "Find a table",
        text: "Type a few letters to jump straight to the table you need.",
      },
    ],
  },
];

const trackRows = [
  { id: "1028", name: "Olivia Rhye", role: "admin", status: "active", change: "added" },
  { id: "1027", name: "Phoenix Baker", role: "admin", status: "active", change: "modified" },
  { id: "1026", name: "Lana Steiner", role: "viewer", status: "inactive", change: "deleted" },
  { id: "1025", name: "Demi Wilkinson", role: "editor", status: "active", change: "none" },
  { id: "1024", name: "Drew Cano", role: "viewer", status: "active", change: "none" },
];
const trackDetail: Record<string, { tag: string; text: string; time: string }> = {
  added: { tag: "+ INSERT", text: "Row 1028 added · Olivia Rhye", time: "10:42:08" },
  modified: { tag: "~ UPDATE", text: "Row 1027 · role: viewer → admin", time: "10:41:52" },
  deleted: { tag: "− DELETE", text: "Row 1026 removed · kept in history", time: "10:40:16" },
};

function TrackScreen({ focus }: { focus: string }) {
  const detail = trackDetail[focus] ?? { tag: "", text: "", time: "" };
  return (
    <>
      <div className="scr-bar">
        <span>
          <Table2 size={15} />
          public.users
        </span>
        <span className="scr-chip">Recent changes · 3</span>
      </div>
      <div className="scr-row scr-head">
        <span>id</span>
        <span>name</span>
        <span>role</span>
        <span>status</span>
      </div>
      {trackRows.map((row) => (
        <div
          key={row.id}
          className={`scr-row is-${row.change} ${row.change === focus ? "is-focus" : "is-dim"}`}
        >
          <span>{row.id}</span>
          <span>{row.name}</span>
          <span>
            <span className={row.change === "modified" ? "scr-cell-hot" : ""}>{row.role}</span>
          </span>
          <span>{row.status}</span>
        </div>
      ))}
      <div className={`scr-detail is-${focus}`}>
        <b>{detail.tag}</b>
        <span>{detail.text}</span>
        <time>{detail.time}</time>
      </div>
    </>
  );
}

const environments = [
  {
    id: "local",
    name: "Local",
    database: "acme_local",
    host: "localhost:5432",
    color: "var(--added)",
  },
  {
    id: "staging",
    name: "Staging",
    database: "acme_staging",
    host: "staging-db:5432",
    color: "var(--modified)",
  },
  {
    id: "production",
    name: "Production",
    database: "acme_production",
    host: "live-db:5432",
    color: "var(--lavender)",
  },
];

function SwitchScreen({ active }: { active: string }) {
  const current = environments.find((env) => env.id === active) ?? environments[0];
  return (
    <>
      <div className="scr-bar">
        <span>
          <Database size={15} />
          Connections
        </span>
        <span className="scr-chip">3 saved</span>
      </div>
      <div className="scr-envs">
        {environments.map((env) => (
          <div
            key={env.id}
            className={`scr-env ${env.id === active ? "is-active" : ""}`}
            style={{ "--env": env.color } as CSSProperties}
          >
            <strong>
              <i />
              {env.name}
            </strong>
            <code>{env.database}</code>
            <code>{env.host}</code>
            <em>{env.id === active ? "Connected" : "Saved"}</em>
          </div>
        ))}
      </div>
      <div className="scr-status">
        <span className="status-dot" style={{ background: current?.color }} />
        <span>Viewing {current?.database}</span>
        <small>public · 5 tables · tracking enabled</small>
      </div>
    </>
  );
}

const tableColumns: Record<string, [string, string][]> = {
  users: [
    ["id", "int4"],
    ["name", "varchar"],
    ["email", "varchar"],
    ["role", "varchar"],
    ["created_at", "timestamp"],
  ],
  orders: [
    ["id", "int4"],
    ["user_id", "int4"],
    ["total", "numeric"],
    ["status", "varchar"],
    ["created_at", "timestamp"],
  ],
  payments: [
    ["id", "int4"],
    ["order_id", "int4"],
    ["amount", "numeric"],
    ["method", "varchar"],
    ["paid_at", "timestamp"],
  ],
};

function ExploreScreen({ mode }: { mode: string }) {
  const selected = mode === "pinned" ? "users" : mode === "search" ? "payments" : "orders";
  const columns = tableColumns[selected] ?? [];
  const node = (name: string, child = true) => (
    <div
      key={name}
      className={`scr-node ${child ? "is-child" : ""} ${name === selected ? "is-on" : ""}`}
    >
      <Table2 size={14} />
      {name}
      {mode === "pinned" && !child && <Pin size={12} />}
    </div>
  );
  return (
    <div className="scr-tree">
      <div className="scr-side">
        <div className={`scr-search ${mode === "search" ? "is-typing" : ""}`}>
          <Search size={14} />
          <span>{mode === "search" ? "pa" : "Find a table..."}</span>
        </div>
        {mode === "schemas" && (
          <>
            <div className="scr-node">
              <ChevronDown size={14} />
              public<small>5 tables</small>
            </div>
            {["users", "orders", "products", "payments", "sessions"].map((name) => node(name))}
            <div className="scr-node">
              <ChevronRight size={14} />
              auth<small>2 tables</small>
            </div>
          </>
        )}
        {mode === "pinned" && (
          <>
            <div className="scr-caption">PINNED</div>
            {["users", "orders"].map((name) => node(name, false))}
            <div className="scr-caption">SCHEMAS</div>
            <div className="scr-node">
              <ChevronRight size={14} />
              public<small>5 tables</small>
            </div>
            <div className="scr-node">
              <ChevronRight size={14} />
              auth<small>2 tables</small>
            </div>
          </>
        )}
        {mode === "search" && (
          <>
            <div className="scr-caption">1 MATCH</div>
            {node("payments", false)}
          </>
        )}
      </div>
      <div className="scr-cols">
        <div className="scr-bar">
          <span>
            <Table2 size={15} />
            public.{selected}
          </span>
          <span className="scr-chip">{columns.length} columns</span>
        </div>
        {columns.map(([name, type]) => (
          <div className="scr-col" key={name}>
            <span>{name}</span>
            <small>{type}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

type TourProps = {
  playing: boolean;
  canAutoplay: boolean;
  onManual: () => void;
  onToggle: () => void;
};

function ShowPanel({
  panel,
  index,
  total,
  playing,
  canAutoplay,
  onManual,
  onToggle,
}: TourProps & { panel: ShowPanelData; index: number; total: number }) {
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const tab = panel.tabs[active] ?? panel.tabs[0];

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const select = (next: number) => {
    setActive((next + panel.tabs.length) % panel.tabs.length);
    onManual();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = panel.tabs.length - 1;
    const moves: Record<string, number> = {
      ArrowRight: active + 1,
      ArrowDown: active + 1,
      ArrowLeft: active - 1,
      ArrowUp: active - 1,
      Home: 0,
      End: last,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = (target + panel.tabs.length) % panel.tabs.length;
    select(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <article
      ref={ref}
      className={`show-panel tone-${panel.tone} ${playing ? "is-playing" : ""} ${inView ? "in-view" : ""}`}
      style={{ "--i": index } as CSSProperties}
      aria-labelledby={`show-${panel.id}-title`}
    >
      <div className="show-top">
        <span className="show-index">
          0{index + 1} / 0{total}
        </span>
        {canAutoplay && (
          <button type="button" className="tour-toggle" onClick={onToggle}>
            {playing ? <Pause size={15} /> : <Play size={15} />}
            {playing ? "Pause tour" : "Play tour"}
          </button>
        )}
        <h3 id={`show-${panel.id}-title`}>{panel.title}</h3>
        <p>{panel.lead}</p>
        <div
          className="show-stage"
          role="tabpanel"
          id={`show-${panel.id}-panel`}
          aria-labelledby={`show-${panel.id}-tab-${tab.id}`}
        >
          <p className="sr-only">
            {tab.title}: {tab.text} Illustrated with sample data.
          </p>
          <div className="scr" aria-hidden="true">
            <div className="scr-body" key={tab.id}>
              {panel.id === "track" ? (
                <TrackScreen focus={tab.id} />
              ) : panel.id === "switch" ? (
                <SwitchScreen active={tab.id} />
              ) : (
                <ExploreScreen mode={tab.id} />
              )}
            </div>
          </div>
        </div>
      </div>
      <div
        className="show-tabs"
        role="tablist"
        aria-label={`${panel.title} views`}
        onKeyDown={onKeyDown}
        onKeyUp={(event) => {
          // Stacked panels can cover each other, so bring a tab reached with the keyboard into view.
          if (event.key === "Tab") ref.current?.scrollIntoView({ block: "center" });
        }}
      >
        {panel.tabs.map((item, tabIndex) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`show-${panel.id}-tab-${item.id}`}
            aria-selected={tabIndex === active}
            aria-controls={`show-${panel.id}-panel`}
            tabIndex={tabIndex === active ? 0 : -1}
            className="show-tab"
            onClick={() => select(tabIndex)}
          >
            <strong>{item.title}</strong>
            <span>{item.text}</span>
            <span className="tab-track" aria-hidden="true">
              <span
                className="tab-fill"
                onAnimationEnd={() => {
                  if (tabIndex === active) setActive((active + 1) % panel.tabs.length);
                }}
              />
            </span>
          </button>
        ))}
      </div>
    </article>
  );
}

/** Three stacked product panels, each with three tabs that swap a sample screen. */
export function Showcase(props: TourProps) {
  return (
    <div className="showcase container">
      {panels.map((panel, index) => (
        <ShowPanel key={panel.id} panel={panel} index={index} total={panels.length} {...props} />
      ))}
    </div>
  );
}
