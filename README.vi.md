# lam-video-ngan

> **Về cái tên:** `lam-video-ngan` = *làm video ngắn* (make short videos).

Một skill cho [Claude Code](https://claude.com/claude-code) để làm **video ngắn dọc bắt đầu từ nỗi
đau của người xem** (TikTok / Reels / Shorts, 1080x1920, tối đa 45 giây): từ ý tưởng đến file MP4
đã kiểm tra và caption. [English](README.md)

![video mẫu](docs/sample.gif)

Video mẫu ở trên được dựng bằng một lệnh từ `samples/sample.script.json`. Mỗi video đi qua mười
bước, skill không bỏ bước nào:

1. **nỗi đau** của người xem, có bằng chứng; 2. **ba câu hỏi** kèm nguồn; 3. **cổng giá trị** (mọi
điểm từ 9 trở lên, điểm chung = điểm thấp nhất); 4. **kịch bản**; 5. **giọng đọc** (mặc định miễn
phí); 6. **dựng** (Remotion + ffmpeg); 7. **kiểm tra tự động** (vùng an toàn, bố cục, file); 8.
**người duyệt độc lập** (đạt = mọi điểm từ 8); 9. **bản cuối** sau khi chủ kênh đồng ý; 10.
**caption**.

Mặc định có sẵn (`references/rules.md`): thời lượng lời đọc **tối đa 45 giây** (cổng cứng); câu đầu
nói thẳng nỗi đau hoặc lợi ích; **một câu mẫu để sao chép** và lời kêu gọi lưu video; nói với người
đang lướt; so sánh với 2-3 video đứng đầu trước khi viết kịch bản; chữ nằm trong vùng an toàn của
TikTok / Reels.

## Cài đặt

Cần Node 20+ và ffmpeg + ffprobe trong PATH.

```
git clone <repo này> ~/.claude/skills/lam-video-ngan      # hoặc thư mục bất kỳ; gốc repo chính là skill
cd ~/.claude/skills/lam-video-ngan
npm run setup                                          # cài thư viện của template và giọng đọc
cp agents/video-reviewer.md ~/.claude/agents/          # người duyệt độc lập (nên có)
```

Lần render đầu sẽ tải Chrome headless của Remotion (khoảng 130 MB).

## Cách dùng

Trong Claude Code: "làm video ngắn về <nỗi đau>" hoặc `/lam-video-ngan`. Agent đi theo các bước trong
`SKILL.md`. Phần cơ khí cũng chạy riêng được:

```
npm run render:sample                                  # mẫu 3 cảnh (tiếng Anh) -> out/sample.mp4
node scripts/make-video.mjs samples/sample-vi.script.json out/sample-vi   # mẫu tiếng Việt
node scripts/make-video.mjs my.script.json out/my-video                   # kịch bản của bạn
```

`make-video.mjs` chạy: giọng đọc -> thời gian từng từ và cue -> cổng 45 giây -> render ->
frame-check -> kiểm tra file; thoát với mã khác 0 khi một bước kiểm tra hỏng (3 = cổng 45 giây,
1 = kiểm tra, 2 = chưa cài). Định dạng kịch bản: `references/script-format.md`.

## Giọng đọc

- **Mặc định, miễn phí:** giọng neural của Microsoft Edge qua [msedge-tts](https://www.npmjs.com/package/msedge-tts)
  (MIT), không cần key. `node scripts/tts_edge.mjs --voices vi` liệt kê giọng. Nếu dịch vụ không
  trả thời gian từng từ cho một giọng, thời gian được ước lượng (lệch khoảng 150 ms) và script sẽ
  báo.
- **Tùy chọn, trả phí:** ElevenLabs, `scripts/tts_elevenlabs.mjs`, key lấy từ biến môi trường.
  (Viết theo API công bố của dịch vụ; chưa chạy thử vì không có key.)
- **Cách đọc từ:** bảng chỉnh sửa được `references/pronunciations.md`, có ví dụ tiếng Việt. Lời đọc
  được viết lại theo cách phát âm; chữ trên màn hình giữ nguyên.

## Biến môi trường

Key chỉ được đọc từ biến môi trường. Không bao giờ ghi key vào file.

| Biến | Dùng bởi | Ý nghĩa |
|---|---|---|
| `ELEVENLABS_API_KEY` | `scripts/tts_elevenlabs.mjs` | key ElevenLabs của bạn (tùy chọn) |
| `ELEVENLABS_VOICE_ID` | như trên | id giọng (hoặc `--voice`) |
| `ELEVENLABS_MODEL` | như trên | mặc định `eleven_multilingual_v2` |
| `LVN_EDGE_VOICE` | `scripts/tts_edge.mjs` | tên giọng Edge mặc định |
| `FFMPEG`, `FFPROBE` | script, gói duyệt | đường dẫn nếu không có trong PATH |
| `LVN_WHISPER`, `LVN_WHISPER_MODEL` | `template/tools/review-pack.mjs` | file chạy whisper.cpp và model ggml để lấy bản ghi lời cho người duyệt (hoặc dùng `--no-transcript`) |

## Trong repo có gì

| Đường dẫn | Nội dung |
|---|---|
| `SKILL.md` | skill: các mặc định và các bước theo thứ tự, mỗi bước nêu file dùng |
| `scripts/` | `make-video.mjs` (chạy cả chuỗi), `tts_edge.mjs`, `tts_elevenlabs.mjs`, `build_props.mjs`, `render.mjs`, `check-video.mjs` |
| `template/` | project Remotion (các kiểu cảnh, giao diện, vùng an toàn), công cụ kiểm tra và bảng chấm của người duyệt |
| `references/` | luật, tìm nỗi đau, ba câu hỏi, cổng giá trị, định dạng kịch bản, caption, bảng phát âm |
| `agents/video-reviewer.md` | agent người duyệt độc lập |
| `samples/` | hai kịch bản mẫu |

## Giấy phép

MIT, xem `LICENSE`. Phông chữ: SIL OFL (`template/public/fonts`). Emoji: Fluent Emoji 3D, MIT,
Microsoft (`template/public/emoji/CREDITS.md`).
