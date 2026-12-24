"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Database,
  MoreHorizontal,
  Pin,
  Search,
  Settings2,
  ShieldCheck,
  Table2,
  Zap,
} from "lucide-react";

import { Brand } from "./Brand";

type Change = "added" | "modified" | "deleted" | "none";
type Row = { cells: string[]; change: Change; hot?: number };
type TableData = { columns: [string, string][]; total: number; rows: Row[] };
type EnvironmentId = "Local" | "Staging" | "Production";

// Sample data only: this preview never connects to a real database.
const tableData: Record<string, TableData> = {
  users: {
    total: 1028,
    columns: [
      ["id", "int4"],
      ["name", "varchar"],
      ["role", "varchar"],
      ["status", "varchar"],
      ["email", "varchar"],
      ["created_at", "timestamp"],
    ],
    rows: [
      {
        cells: ["1028", "Olivia Rhye", "admin", "active", "olivia@acme.dev", "2026-12-24 10:42:08"],
        change: "added",
      },
      {
        cells: ["1027", "Phoenix Baker", "admin", "active", "phoenix@acme.dev", "2026-12-24 10:41:52"],
        change: "modified",
        hot: 2,
      },
      {
        cells: ["1026", "Lana Steiner", "viewer", "inactive", "lana@acme.dev", "2026-12-24 10:40:16"],
        change: "deleted",
      },
      {
        cells: ["1025", "Demi Wilkinson", "editor", "active", "demi@acme.dev", "2026-12-24 10:38:24"],
        change: "none",
      },
      {
        cells: ["1024", "Drew Cano", "viewer", "active", "drew@acme.dev", "2026-12-24 10:36:11"],
        change: "none",
      },
      {
        cells: ["1023", "Natali Craig", "admin", "active", "natali@acme.dev", "2026-12-24 10:32:47"],
        change: "none",
      },
    ],
  },
  orders: {
    total: 5012,
    columns: [
      ["id", "int4"],
      ["user_id", "int4"],
      ["total", "numeric"],
      ["status", "varchar"],
      ["created_at", "timestamp"],
    ],
    rows: [
      { cells: ["5012", "1028", "149.00", "pending", "2026-12-24 10:43:30"], change: "added" },
      {
        cells: ["5011", "1024", "64.50", "shipped", "2026-12-24 10:39:02"],
        change: "modified",
        hot: 3,
      },
      { cells: ["5010", "1025", "212.90", "paid", "2026-12-24 10:21:44"], change: "none" },
      { cells: ["5009", "1023", "18.00", "paid", "2026-12-24 09:58:10"], change: "none" },
      { cells: ["5008", "1027", "75.25", "shipped", "2026-12-24 09:40:37"], change: "none" },
      { cells: ["5007", "1024", "330.00", "paid", "2026-12-24 09:12:05"], change: "none" },
    ],
  },
  products: {
    total: 256,
    columns: [
      ["id", "int4"],
      ["name", "varchar"],
      ["price", "numeric"],
      ["stock", "int4"],
      ["updated_at", "timestamp"],
    ],
    rows: [
      {
        cells: ["256", "Desk lamp", "39.00", "12", "2026-12-24 10:30:18"],
        change: "modified",
        hot: 3,
      },
      { cells: ["255", "Notebook A5", "6.50", "480", "2026-12-23 17:04:51"], change: "none" },
      { cells: ["254", "USB-C hub", "54.90", "73", "2026-12-23 15:22:09"], change: "none" },
      { cells: ["253", "Monitor arm", "89.00", "31", "2026-12-22 11:47:33"], change: "none" },
      { cells: ["252", "Laptop stand", "45.00", "118", "2026-12-21 09:15:40"], change: "none" },
      { cells: ["251", "Cable tray", "22.00", "64", "2026-12-20 14:02:26"], change: "none" },
    ],
  },
  payments: {
    total: 4870,
    columns: [
      ["id", "int4"],
      ["order_id", "int4"],
      ["amount", "numeric"],
      ["method", "varchar"],
      ["paid_at", "timestamp"],
    ],
    rows: [
      { cells: ["4870", "5010", "212.90", "card", "2026-12-24 10:22:01"], change: "added" },
      { cells: ["4869", "5009", "18.00", "card", "2026-12-24 09:58:44"], change: "none" },
      { cells: ["4868", "5008", "75.25", "transfer", "2026-12-24 09:41:12"], change: "none" },
      { cells: ["4867", "5007", "330.00", "card", "2026-12-24 09:12:39"], change: "none" },
      { cells: ["4866", "5006", "12.40", "wallet", "2026-12-24 08:50:03"], change: "none" },
      { cells: ["4865", "5005", "99.00", "card", "2026-12-24 08:31:57"], change: "none" },
    ],
  },
  sessions: {
    total: 342,
    columns: [
      ["id", "int4"],
      ["user_id", "int4"],
      ["device", "varchar"],
      ["expires_at", "timestamp"],
    ],
    rows: [
      { cells: ["342", "1026", "Windows · Edge", "2026-12-24 10:40:16"], change: "deleted" },
      { cells: ["341", "1028", "Windows · Chrome", "2026-12-25 10:42:08"], change: "none" },
      { cells: ["340", "1027", "macOS · Safari", "2026-12-25 09:15:22"], change: "none" },
      { cells: ["339", "1025", "Windows · Firefox", "2026-12-25 08:03:49"], change: "none" },
      { cells: ["338", "1024", "Android · Chrome", "2026-12-25 07:46:10"], change: "none" },
      { cells: ["337", "1023", "Windows · Chrome", "2026-12-25 07:12:31"], change: "none" },
    ],
  },
};
const tableNames = Object.keys(tableData);

const environments: { id: EnvironmentId; database: string; scale: number; shows: Change[] }[] = [
  { id: "Local", database: "acme_local", scale: 1, shows: ["added", "modified", "deleted"] },
  { id: "Staging", database: "acme_staging", scale: 6, shows: ["added", "modified"] },
  { id: "Production", database: "acme_production", scale: 41, shows: ["modified"] },
];

export function DatabasePreview() {
  const [environmentId, setEnvironmentId] = useState<EnvironmentId>("Local");
  const [table, setTable] = useState("users");
  const [view, setView] = useState("All rows");
  const [query, setQuery] = useState("");

  const environment = environments.find((item) => item.id === environmentId) ?? environments[0];
  const shows = environment?.shows ?? [];
  const changeOf = (row: Row): Change => (shows.includes(row.change) ? row.change : "none");
  const changesIn = (name: string) =>
    (tableData[name]?.rows ?? []).filter((row) => changeOf(row) !== "none").length;
  const data = tableData[table] ?? { columns: [], total: 0, rows: [] };
  const total = (data.total * (environment?.scale ?? 1)).toLocaleString("en-US");
  const rows = data.rows.filter(
    (row) =>
      (view !== "Recent changes" || changeOf(row) !== "none") &&
      row.cells.join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="preview-shell" id="product-preview">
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
          {environments.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setEnvironmentId(item.id)}
              aria-pressed={environmentId === item.id}
              className={environmentId === item.id ? "selected" : ""}
            >
              <span className={`env-dot ${item.id.toLowerCase()}`} />
              {item.id}
            </button>
          ))}
        </div>
        <span className="connected">
          <span className="status-dot" /> Connected
        </span>
        <Settings2 size={15} />
      </div>
      <div className="app-body">
        <div className="app-sidebar">
          <div className="database-label">
            <Database size={13} /> {environment?.database}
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
          <button
            type="button"
            className={`table-link ${table === "users" ? "active" : ""}`}
            onClick={() => setTable("users")}
          >
            <Table2 size={13} />
            users
            <span className="tiny-dot" />
          </button>
          <div className="schema-label">
            <ChevronDown size={11} /> public <span>{tableNames.length} tables</span>
          </div>
          {tableNames.map((name) => (
            <button
              type="button"
              key={name}
              className={`table-link ${table === name ? "active" : ""}`}
              onClick={() => setTable(name)}
            >
              <Table2 size={13} />
              {name}
              {changesIn(name) > 0 && <span className="table-count">{changesIn(name)}</span>}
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
        </div>
        <div className="table-pane">
          <div className="table-heading">
            <span>
              <span className="text-muted-foreground">public</span> <ChevronRight size={12} />
              <Table2 size={14} />
              <strong>{table}</strong>
              <span className="row-count">{total} rows</span>
            </span>
            <span className="pin-label">
              {table === "users" && (
                <>
                  <Pin size={12} />
                  Pinned{" "}
                </>
              )}
              <MoreHorizontal size={16} />
            </span>
          </div>
          <div className="table-tools">
            <div className="view-tabs">
              {["All rows", "Recent changes"].map((tab) => (
                <button
                  type="button"
                  key={tab}
                  onClick={() => setView(tab)}
                  aria-pressed={view === tab}
                  className={view === tab ? "active" : ""}
                >
                  {tab}
                  {tab === "Recent changes" && <span>{changesIn(table)}</span>}
                </button>
              ))}
            </div>
            <label className="table-search">
              <Search size={12} />
              <input
                aria-label="Search demo rows"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter rows..."
              />
            </label>
            <span className="columns-label">
              <Settings2 size={12} /> {data.columns.length}/{data.columns.length} cols
            </span>
          </div>
          <div className="grid-scroll">
            <table className="data-grid">
              <thead>
                <tr>
                  <th className="row-number">#</th>
                  {data.columns.map(([name, type], index) => (
                    <th key={name}>
                      {index === 0 && <span className="key-icon">⌑ </span>}
                      {name} <small>{type}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const change = changeOf(row);
                  return (
                    <tr key={row.cells[0]} className={`row-${change}`}>
                      <td className="row-number">{index + 1}</td>
                      {row.cells.map((cell, cellIndex) => {
                        const hot = change === "modified" && row.hot === cellIndex;
                        const pill = cell === "active" || cell === "inactive";
                        return (
                          <td key={cellIndex} className={hot ? "cell-modified" : ""}>
                            {pill ? <span className={`cell-status ${cell}`}>{cell}</span> : cell}
                            {hot && <span className="cell-change-dot" />}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length === 0 && (
              <p className="empty-demo">
                {view === "Recent changes" && !query
                  ? "No recent changes in this sample table."
                  : "No matching sample rows."}
              </p>
            )}
          </div>
          <div className="grid-footer">
            <span>
              Showing {rows.length} of {total} rows
            </span>
            <span>
              <span className="status-dot" /> Tracking on <span className="footer-divider">|</span>{" "}
              <Zap size={10} /> Cached on your computer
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
