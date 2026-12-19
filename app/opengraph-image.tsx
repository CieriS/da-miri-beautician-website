import { ImageResponse } from "next/og";

export const alt = "Da Miri — Massaggi e cerette";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share preview: warm neutral background, soft "stone" circles, centred title. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #f6efe7 0%, #e9dccd 100%)",
          color: "#3b2f28",
          fontFamily: "serif",
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", left: 80, bottom: 70, width: 150, height: 90, borderRadius: 999, background: "#c9b6a3", display: "flex" }} />
        <div style={{ position: "absolute", left: 150, bottom: 140, width: 110, height: 66, borderRadius: 999, background: "#b39c86", display: "flex" }} />
        <div style={{ position: "absolute", left: 200, bottom: 190, width: 74, height: 44, borderRadius: 999, background: "#9c8470", display: "flex" }} />
        <div style={{ position: "absolute", right: -120, top: -120, width: 420, height: 420, borderRadius: 999, border: "2px solid #c9b6a3", display: "flex" }} />
        <div style={{ fontSize: 112, fontStyle: "italic", display: "flex" }}>Da Miri</div>
        <div style={{ width: 120, height: 2, background: "#9c8470", margin: "28px 0", display: "flex" }} />
        <div style={{ fontSize: 52, letterSpacing: 2, display: "flex" }}>Massaggi e cerette</div>
      </div>
    ),
    size,
  );
}
