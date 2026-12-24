import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const alt = "PgLens — Every table. Every change. In focus.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const logoPngBase64 = readFileSync(
  path.join(process.cwd(), "public", "images", "pglens-pg-icon.png"),
).toString("base64");
const logoDataUri = `data:image/png;base64,${logoPngBase64}`;

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          backgroundColor: "#0c1112",
          backgroundImage:
            "radial-gradient(ellipse at 50% 18%, rgba(92, 225, 169, 0.16), transparent 60%), linear-gradient(rgba(92, 225, 169, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(92, 225, 169, 0.04) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 64px 64px, 64px 64px",
          color: "#eff5f3",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoDataUri}
              alt="PgLens"
              width={52}
              height={52}
              style={{ objectFit: "contain" }}
            />
            <div style={{ display: "flex", fontSize: 36, letterSpacing: "-1.2px" }}>
              <span style={{ fontWeight: 700 }}>Pg</span>
              <span style={{ fontWeight: 400, color: "#dce6e3" }}>Lens</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 20px",
              borderRadius: 999,
              border: "1px solid rgba(92, 225, 169, 0.3)",
              background: "rgba(92, 225, 169, 0.08)",
              color: "#5ce1a9",
              fontSize: 18,
              fontWeight: 500,
            }}
          >
            Free · Windows · macOS · Linux
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: 74,
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: "-3px",
            }}
          >
            <span>Every table. Every change.</span>
            <span style={{ color: "#5ce1a9" }}>In focus.</span>
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.4,
              color: "#9aa8a6",
              maxWidth: 880,
            }}
          >
            Explore every PostgreSQL table, spot row and cell-level changes instantly, and keep
            your data local on your computer.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
            paddingTop: 28,
            fontSize: 20,
            color: "#9aa8a6",
          }}
        >
          <div style={{ display: "flex", gap: 28 }}>
            <span style={{ color: "#5ce1a9" }}>● Added rows</span>
            <span style={{ color: "#eab64f" }}>● Modified cells</span>
            <span style={{ color: "#ef736e" }}>● Deleted rows</span>
          </div>
          <span>Local-first PostgreSQL Inspector</span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
