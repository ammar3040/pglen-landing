type LensRow = {
  cells: [string, string, string, string];
  change: "added" | "modified" | "deleted" | "none";
  hot?: number;
};

// Sample rows only. The same table is drawn twice: once plain, once through the lens.
const rows: LensRow[] = [
  { cells: ["1028", "Olivia Rhye", "admin", "active"], change: "added" },
  { cells: ["1027", "Phoenix Baker", "admin", "active"], change: "modified", hot: 2 },
  { cells: ["1026", "Lana Steiner", "viewer", "inactive"], change: "deleted" },
  { cells: ["1025", "Demi Wilkinson", "editor", "active"], change: "none" },
  { cells: ["1024", "Drew Cano", "viewer", "active"], change: "none" },
  { cells: ["1023", "Natali Craig", "admin", "active"], change: "modified", hot: 2 },
  { cells: ["1022", "Orlando Diggs", "editor", "active"], change: "none" },
  { cells: ["1021", "Kate Morrison", "viewer", "active"], change: "added" },
];
const tags = { added: "+ added", modified: "~ edited", deleted: "− deleted", none: "" };

function Table({ focus }: { focus: boolean }) {
  return (
    <div className={`lens-layer ${focus ? "lens-focus" : "lens-plain"}`}>
      <div className="scr-row scr-head">
        <span>id</span>
        <span>name</span>
        <span>role</span>
        <span>status</span>
      </div>
      {rows.map((row) => (
        <div
          key={row.cells[0]}
          className={`scr-row ${focus && row.change !== "none" ? `is-focus is-${row.change}` : ""}`}
        >
          {row.cells.map((cell, index) => (
            <span key={index}>
              <span className={focus && row.hot === index ? "scr-cell-hot" : ""}>{cell}</span>
            </span>
          ))}
          {focus && row.change !== "none" && <em className="lens-tag">{tags[row.change]}</em>}
        </div>
      ))}
    </div>
  );
}

/** A circular lens that opens with scroll, turning a plain table into one with its changes in focus. */
export function LensReveal() {
  return (
    <div className="lens-stage" data-scroll aria-hidden="true">
      <Table focus={false} />
      <Table focus />
      <div className="lens-ring" />
      <span className="lens-label lens-label-a">public.users · plain view</span>
      <span className="lens-label lens-label-b">through PgLens</span>
    </div>
  );
}
