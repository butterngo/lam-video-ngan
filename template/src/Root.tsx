import React from "react";
import { AbsoluteFill, Composition } from "remotion";
import { Background, Channel } from "./Channel";
import { C, FitText, SANS, SERIF, useFonts } from "./theme";
import { SAFE_916, type ChannelProps } from "./types";

// 20 Vietnamese strings with stacked marks (ệ ự ộ ầ ẫ ...), for the diacritics check.
export const DIACRITICS = [
  "Nghệ thuật kể chuyện",
  "Sự thật được kiểm chứng",
  "Hội đồng quản trị họp",
  "Tầm nhìn dẫn đầu",
  "Mẫu người dễ mến",
  "Kiệt sức vì việc vặt",
  "Lựa chọn của người dùng",
  "Phương pháp đột phá",
  "Bộ não chung của đội",
  "Hệ thống tự động hoá",
  "Sẵn sàng cho thử nghiệm",
  "Những điều chưa kể",
  "Ngẫm nghĩ trước khi viết",
  "Cuộc sống ở thế kỷ mới",
  "Đầy đủ dữ liệu thật",
  "Kỷ luật tạo nên thói quen",
  "Khuyết điểm và ưu điểm",
  "Tiễn biệt, hẹn gặp lại",
  "Chữ Ệ Ự Ộ Ầ Ẫ Ẽ Ỡ Ữ in hoa",
  "Lời nhắc ngắn, mỗi ngày một bước",
];

const Sheet: React.FC = () => {
  if (!useFonts()) return <Background />;
  return (
    <AbsoluteFill>
      <Background />
      <div style={{ position: "absolute", left: 40, top: 30, width: 1000, fontFamily: SANS, fontWeight: 800, fontSize: 34, color: C.orange }}>Kiểm tra dấu tiếng Việt · ExtraBold / Serif / Phụ đề</div>
      {DIACRITICS.map((s, i) => (
        <div key={i} style={{ position: "absolute", left: 40, top: 90 + i * 91, width: 1000, height: 88, display: "flex", alignItems: "center", gap: 18, borderBottom: `1px solid ${C.ink}22` }}>
          <div style={{ width: 40, fontFamily: SANS, fontWeight: 600, fontSize: 22, color: C.ink2 }}>{i + 1}</div>
          <FitText w={460} h={78} max={50} min={20} weight={800} box={`sans-${i}`} style={{ whiteSpace: "nowrap" }}>
            {s}
          </FitText>
          <FitText w={300} h={78} max={34} min={16} weight={800} family={SERIF} box={`serif-${i}`} style={{ whiteSpace: "nowrap" }}>
            {s}
          </FitText>
          <FitText w={160} h={78} max={22} min={12} weight={600} box={`small-${i}`}>
            {s}
          </FitText>
        </div>
      ))}
    </AbsoluteFill>
  );
};

const EMPTY: ChannelProps = { width: 1080, height: 1920, fps: 30, durationSec: 3, audio: null, safe: SAFE_916, scenes: [{ index: 0, from: 0, to: 3, scene: "slide", kind: "title", text: "lam-video-ngan", words: [] }] };

export const Root: React.FC = () => (
  <>
    <Composition
      id="LamVideoNganChannel"
      component={Channel as unknown as React.FC<Record<string, unknown>>}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={90}
      defaultProps={EMPTY as unknown as Record<string, unknown>}
      calculateMetadata={({ props }) => {
        const p = props as unknown as ChannelProps;
        return { durationInFrames: Math.max(1, Math.round(p.durationSec * p.fps)), fps: p.fps, width: p.width, height: p.height };
      }}
    />
    <Composition id="DiacriticsSheet" component={Sheet} width={1080} height={1920} fps={30} durationInFrames={1} />
  </>
);


