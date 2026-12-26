import { ImageResponse } from "next/og";

export const dynamic = "force-dynamic";

function clamp(value: string | null, max: number) {
  if (!value) return "";
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trim()}…` : clean;
}

function accentColor(value: string | null) {
  if (value && /^[0-9a-fA-F]{6}$/.test(value)) return `#${value}`;
  return "#ad5837";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const title = clamp(url.searchParams.get("title"), 96) || "Nian — Portfolio";
  const subtitle = clamp(url.searchParams.get("subtitle"), 120);
  const locale = url.searchParams.get("locale") === "en" ? "en" : "vi";
  const eyebrow =
    clamp(url.searchParams.get("eyebrow"), 64) ||
    (locale === "en" ? "EDITORIAL DOSSIER & PAPER INDEX" : "HỒ SƠ BIÊN TẬP & MỤC LỤC DỰ ÁN");
  const accent = accentColor(url.searchParams.get("accent"));
  const marks = ["#f6b84c", "#4e89bb", accent, "#b99571", "#c4aa6b"];
  const titleSize = title.length > 54 ? 54 : title.length > 34 ? 62 : 70;

  const response = new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 84px",
        color: "#17140f",
        backgroundColor: "#f1ece3",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #d5ccbd",
          paddingBottom: "20px",
          fontSize: 19,
          color: "#5c5347",
        }}
      >
        <span style={{ color: "#17140f", fontWeight: 600 }}>Nian</span>
        <span>{eyebrow}</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", maxWidth: "1010px" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: titleSize,
            fontWeight: 500,
            lineHeight: 1.08,
            letterSpacing: -2,
          }}
        >
          <span>{title}</span>
        </div>
        {subtitle ? (
          <div style={{ marginTop: 24, color: "#5c5347", fontSize: 27, lineHeight: 1.35 }}>
            {subtitle}
          </div>
        ) : null}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid #d5ccbd",
          paddingTop: "20px",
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
        <span style={{ fontSize: 19, color: "#5c5347" }}>niand.id.vn</span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
  response.headers.set("Cache-Control", "public, max-age=86400, s-maxage=604800, immutable");
  return response;
}
