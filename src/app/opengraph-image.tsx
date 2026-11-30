import { ImageResponse } from "next/og";

export const alt = "Nian — Editorial Dossier & Paper Index";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const marks = ["#f6b84c", "#4e89bb", "#ad5837", "#b99571", "#c4aa6b"];

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "76px 88px",
        color: "#17140f",
        backgroundColor: "#f1ece3",
        fontFamily: "Be Vietnam Pro",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #d5ccbd",
          paddingBottom: "22px",
          fontSize: 20,
          color: "#5c5347",
        }}
      >
        <span style={{ color: "#17140f", fontWeight: 500 }}>Nian</span>
        <span>№ 04 · EDITORIAL DOSSIER &amp; PAPER INDEX</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", maxWidth: "900px" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 74,
            fontWeight: 500,
            lineHeight: 1.02,
            letterSpacing: -2.2,
          }}
        >
          <div>Ideas, systems &amp; tiny details</div>
          <div style={{ color: "#5c5347", fontStyle: "italic", fontWeight: 400 }}>
            set on quiet paper.
          </div>
        </div>
        <div style={{ marginTop: 28, color: "#5c5347", fontSize: 25, fontWeight: 400 }}>
          Nian Nguyen · Creative technologist · Vietnam (UTC+7)
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid #d5ccbd",
          paddingTop: "22px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {marks.map((color) => (
            <div
              key={color}
              style={{
                width: 14,
                height: 14,
                borderRadius: "50%",
                backgroundColor: color,
              }}
            />
          ))}
        </div>
        <span style={{ fontSize: 18, color: "#5c5347" }}>nian.id</span>
      </div>
    </div>,
    size,
  );
}
