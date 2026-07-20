import { ImageResponse } from "next/og";

export const alt = "Nian — quiet digital systems in orbit";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        alignItems: "center",
        padding: "90px",
        color: "#f4f1e8",
        background: "radial-gradient(circle at 72% 50%, #5a4520 0 3%, #0b0d13 4% 18%, #040507 42%)",
        fontFamily: "Be Vietnam Pro",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: "760px" }}>
        <div style={{ color: "#e5b95e", fontSize: 20, fontWeight: 600, letterSpacing: 1.1 }}>
          NIAN / PORTFOLIO
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 28,
            fontSize: 78,
            fontWeight: 600,
            lineHeight: 1.02,
            letterSpacing: -2.2,
          }}
        >
          <div>Quiet systems,</div>
          <div>thoughtful details.</div>
        </div>
        <div style={{ marginTop: 32, color: "#aaa79f", fontSize: 24, fontWeight: 400 }}>
          Creative developer · digital products in orbit
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 78,
          width: 320,
          height: 130,
          border: "2px solid rgba(229,185,94,.45)",
          borderRadius: "50%",
          transform: "rotate(-18deg)",
        }}
      />
    </div>,
    size,
  );
}
