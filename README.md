# lam-video-ngan

English: [README.en.md](README.en.md)

> `lam-video-ngan` = **làm video ngắn**.

Bạn nói với Claude Code: *"làm video về 5 mẹo tiết kiệm tiền"*. Claude viết kịch bản tiếng Việt ngắn, chọn cảnh
có sẵn (biểu đồ, bản đồ, quả địa cầu, chữ chuyển động, chuyện tình...), dựng ra **file MP4 dọc 1080x1920**
dùng được ngay cho TikTok / Reels / Shorts, rồi viết luôn caption. Mọi thứ chạy **trên máy bạn**, không cần
tài khoản dịch vụ dựng video nào, không đăng bài thay bạn.

Bên dưới dùng hai bộ dựng mã nguồn mở: **[hyperframes](https://github.com/heygen-com/hyperframes)** (cảnh mẫu, mặc định)
và **[Remotion](https://www.remotion.dev/)** (video giải thích có giọng đọc khớp từng chữ).

## Video mẫu

Bấm vào ảnh để mở file MP4 (GitHub không tự chạy MP4 trong README nên mỗi video có ảnh động xem trước).
Tất cả không có nhạc và không có mặt người thật hay logo.

| | | |
|:--:|:--:|:--:|
| [![Biểu đồ](docs/preview/chart.gif)](samples/videos/chart.mp4)<br>**Biểu đồ** (17 s, 0,4 MB)<br>vòng tròn chia phần + thanh xếp hạng | [![Bản đồ bay](docs/preview/vn-flight.gif)](samples/videos/vn-flight.mp4)<br>**Đường bay Việt Nam** (12 s, 0,5 MB)<br>bản đồ, máy bay bay theo đường cong | [![Địa cầu](docs/preview/globe.gif)](samples/videos/globe.mp4)<br>**Địa cầu bay vào Việt Nam** (14 s, 1,7 MB)<br>3D, zoom vào quốc gia rồi thành phố |
| [![Chuyện tình](docs/preview/love-story.gif)](samples/videos/love-story.mp4)<br>**Chuyện tình 50 năm** (22 s, 1,4 MB)<br>hai trái tim, đôi bóng bên nhau, đồng hồ năm | [![Mẹo](docs/preview/tips.gif)](samples/videos/tips.mp4)<br>**Mẹo ngắn** (20 s, 0,2 MB)<br>chữ chuyển động, trước/sau, gõ chữ | [![Giải thích](docs/preview/explainer.gif)](samples/videos/explainer.mp4)<br>**Video giải thích (Remotion)** (2,1 MB)<br>có giọng đọc miễn phí và phụ đề |

Mỗi video mẫu được dựng từ một file nhỏ trong thư mục `samples/` (ví dụ `samples/chart.plan.json`).
Dựng lại tất cả: `npm run samples`.

## Cài đặt (làm một lần)

Bạn cần: một máy **Windows hoặc Mac** có Internet, và tài khoản **Claude** có dùng được Claude Code
(gói trả phí, xem [tài liệu](https://code.claude.com/docs/en/setup)).

1. **Cài Claude Code.** Cách dễ nhất cho người không rành máy tính: ứng dụng **Claude Desktop**, mở tab **Code**
   ([hướng dẫn](https://code.claude.com/docs/en/desktop-quickstart)). Ai quen terminal thì cài Claude Code bản dòng lệnh
   ([hướng dẫn](https://code.claude.com/docs/en/setup)).
2. **Cài Node.js, git, ffmpeg** (ba phần mềm nhỏ để dựng video). Cách dễ nhất: nhờ Claude, gõ vào ô chat:
   `Kiểm tra giúp tôi node, git, ffmpeg đã cài chưa. Thiếu cái nào thì hướng dẫn cài, hỏi tôi trước khi chạy lệnh.`
   Hoặc tự cài:
   - Windows (PowerShell): `winget install OpenJS.NodeJS.LTS`, `winget install Git.Git`, `winget install Gyan.FFmpeg`
   - macOS (Terminal, cần [Homebrew](https://brew.sh)): `brew install node git ffmpeg`

   Cài xong, **tắt hẳn Claude rồi mở lại** để nó nhận phần mềm mới.
3. **Tải repo này về** rồi mở thư mục đó trong Claude Code:
   ```
   git clone https://github.com/butterngo/lam-video-ngan.git
   ```
   (Trong Claude Desktop: tab Code, chọn **Local**, bấm **Open folder** và chọn thư mục `lam-video-ngan`.)
4. **Cài gói của repo.** Trong Claude Code gõ: `Chạy npm run setup giúp tôi` (hoặc tự chạy `npm run setup` trong thư mục repo).
   Lệnh này tải các gói cần thiết và một trình duyệt Chrome ẩn (khoảng 130 MB). Mất vài phút, chỉ làm một lần.
   Nếu máy đã có Google Chrome hoặc Edge thì hyperframes dùng luôn cái đó.

Kiểm tra: `npm run check` phải báo `All ready.`

## Làm video đầu tiên (3 bước)

1. Mở thư mục repo trong Claude Code.
2. Gõ: **`/lam-video 5 mẹo tiết kiệm tiền cho sinh viên`** (thay bằng chủ đề của bạn). Claude có thể hỏi bạn đúng một
   câu: người xem là ai và họ gặp vấn đề gì.
3. Chờ vài phút. Claude đưa bạn đường dẫn file `out/<tên>.mp4` và caption để đăng. Mở file xem, muốn sửa chữ gì thì nói với Claude.

Không dùng được lệnh `/`? Cứ nói tự nhiên: *"làm video ngắn về ..., dùng skill lam-video-ngan"*.

Muốn thử ngay không cần AI: `node scripts/hf-render.mjs headline-slam out/thu.mp4` dựng một cảnh mẫu.

### Giọng đọc (không bắt buộc)

Mặc định video **không có tiếng**. Bạn tự thêm nhạc trong TikTok (xem mục Nhạc bên dưới). Muốn có giọng đọc tiếng Việt miễn phí
(Microsoft Edge, giọng `vi-VN-NamMinhNeural`, **cần Internet**), nói với Claude: *"thêm giọng đọc"*. Mỗi cảnh sẽ được kéo dài
vừa đủ cho câu đọc. Giọng trả phí ElevenLabs là tuỳ chọn: đặt `ELEVENLABS_API_KEY` và `ELEVENLABS_VOICE_ID` trong biến môi trường
(không bao giờ ghi vào file).

## Danh sách cảnh mẫu (hyperframes)

Chạy `npm run templates` để xem danh sách trong máy. Mỗi cảnh nằm ở `hyperframes/templates/<tên>/` gồm `template.json` (dùng khi nào,
tham số, giới hạn độ dài chữ) và `sample.json` (ví dụ chạy được).

| Cảnh | Dùng khi | Độ dài |
|---|---|---|
| `headline-slam` | tiêu đề 1-5 chữ đập vào màn hình, mở đầu video | 3-10 s |
| `word-rise` | một câu khẳng định, từng chữ nổi lên | 3-12 s |
| `typewriter` | 1-4 dòng gõ ra như đang viết (câu lệnh, trích dẫn) | 3-15 s |
| `bar-ranking` | 2-8 mục xếp hạng theo một con số | 3-15 s |
| `donut-split` | một tổng chia 2-3 phần (cộng lại 100%) | 3-15 s |
| `before-after` | hai khung "trước" và "sau", mỗi khung 2-4 ý | 5-15 s |
| `vn-flight-map` | bản đồ Việt Nam, thành phố và đường bay (Hoàng Sa, Trường Sa luôn thuộc Việt Nam) | 6-20 s |
| `world-globe-zoom` | địa cầu 3D bay vào một quốc gia rồi thành phố | 6-30 s |
| `years-counter` | con số đếm năm tháng trên mặt đồng hồ mùa | 2.5-12 s |
| `two-hearts` | hai trái tim hoà thành một, đập theo nhịp | 2.5-12 s |
| `together-silhouettes` | đôi bóng nắm tay từ trẻ đến già, không có khuôn mặt | 4-14 s |

Video giải thích bằng **Remotion** (`node scripts/make-video.mjs samples/sample-vi.script.json out/giai-thich`) có thêm các cảnh sơ đồ:
`title`, `list`, `number`, `quote`, `compare`, `hub`, `loop`, `grid`, `metaphor`, `route`, `phone`, `waterfall`, `cta`... (xem `template/README.md`).
Cách này đọc giọng và khớp chữ theo từng từ nên **cần Internet** cho giọng đọc.

Muốn thêm cảnh mới? Nhờ Claude: *"thêm một cảnh mẫu mới giống bar-ranking nhưng ..."*.

## Vùng an toàn của TikTok

Nút bấm của app che một phần khung hình. Nội dung quan trọng phải nằm cách **mép trên 220 px, mép dưới 480 px, mép trái và phải 170 px**
(khung 1080x1920). Tất cả cảnh mẫu giữ chữ trong khung x 180-900, y 244-1176, nên nằm gọn trong vùng này. Nền được phép tràn ra ngoài.

## Giấy phép (đọc trước khi đăng hoặc bán)

- **Code của repo này:** MIT ([LICENSE](LICENSE)).
- **hyperframes:** Apache-2.0, dùng thoải mái kể cả thương mại. Repo chỉ gọi lệnh dựng (`render`), tắt gửi số liệu
  (`HYPERFRAMES_NO_TELEMETRY=1`, `DO_NOT_TRACK=1`). Ba cảnh (`headline-slam`, `word-rise`, `typewriter`) được viết lại từ
  registry của hyperframes, nên kèm thông báo Apache-2.0 trong [hyperframes/NOTICE](hyperframes/NOTICE) và
  [hyperframes/THIRD_PARTY.md](hyperframes/THIRD_PARTY.md).
- **Remotion:** miễn phí cho **cá nhân và công ty tối đa 3 người**. Công ty lớn hơn cần mua **giấy phép công ty (Company License)**
  của Remotion: https://www.remotion.pro/license (xem thêm https://www.remotion.dev/docs/license). Nếu bạn nằm ngoài nhóm miễn phí và chưa
  muốn mua, chỉ dùng phần hyperframes (đừng chạy `make-video.mjs`).
- **GSAP, three.js, phông Be Vietnam Pro và Noto Serif, emoji Fluent 3D, dữ liệu bản đồ Natural Earth:** xem
  [hyperframes/THIRD_PARTY.md](hyperframes/THIRD_PARTY.md) và `template/public/emoji/CREDITS.md`. Tất cả cho phép dùng miễn phí.
- **Nhạc:** repo **không đi kèm nhạc** và không tự thêm nhạc. Chỉ dùng nhạc bạn có bản quyền, hoặc thêm nhạc ngay trong TikTok
  (theo điều khoản nhạc của TikTok; tài khoản doanh nghiệp có quy định riêng). Video mẫu không có nhạc.
- **Nội dung do bạn làm ra:** bạn chịu trách nhiệm về số liệu, hình ảnh và lời nói trong video của mình.

## Hỏi đáp

**Máy tôi không có Chrome thì sao?** `npm run setup` tự tải Chrome ẩn của Remotion, hyperframes dùng lại nó.

**Lỗi `ffmpeg` not found?** Cài ffmpeg (mục Cài đặt, bước 2), rồi tắt hẳn Claude và mở lại. `npm run check` sẽ chỉ rõ thiếu gì.

**Dựng chậm?** Cảnh thường mất khoảng 10-30 giây mỗi cảnh. Cảnh 3D (địa cầu) lâu hơn. Máy đang dựng video khác của hyperframes thì phải chờ, vì hyperframes chạy từng việc một.

**Dựng có cần Internet không?** Không, ngoài `npm run setup`. Chỉ riêng giọng đọc (Edge TTS, ElevenLabs) cần mạng.

**Chữ bị tràn hoặc quá dài?** Rút ngắn chữ (mỗi tham số có giới hạn `maxLength` trong `template.json`) và dựng lại.

**Repo có lướt TikTok hay Facebook không?** Không. Phần đó đã bỏ hoàn toàn. Nỗi đau của người xem lấy từ chính bạn và từ thứ bạn đưa cho Claude.

**Claude có đăng bài thay tôi không?** Không. Bạn tự đăng.

## Dành cho người quen dòng lệnh

```bash
npm run setup                                   # một lần
npm run check                                   # kiểm tra máy
npm run templates                               # danh sách cảnh
node scripts/hf-render.mjs bar-ranking out/a.mp4 --dur 8 --theme dark          # một cảnh (dùng sample.json)
node scripts/hf-make.mjs samples/chart.plan.json out/chart.mp4                 # cả video từ file kế hoạch
node scripts/make-video.mjs samples/sample-vi.script.json out/giai-thich       # Remotion + giọng đọc
npm test
```

File kế hoạch (`*.plan.json`): `{ "theme": "dark", "voice": false, "scenes": [ { "template": "bar-ranking", "dur": 7, "say": "câu đọc", "params": { ... } } ] }`.
`params` ghi đè `sample.json` của cảnh. `voice: { "name": "vi-VN-NamMinhNeural" }` bật giọng đọc.

## Trong repo có gì

```
SKILL.md, CLAUDE.md, .claude/commands/lam-video.md   hướng dẫn cho Claude Code (lệnh /lam-video)
hyperframes/        các cảnh mẫu hyperframes + phông + dữ liệu bản đồ (NOTICE, THIRD_PARTY.md)
template/           dự án Remotion (cảnh sơ đồ, phụ đề, công cụ kiểm tra khung hình)
scripts/            hf-make, hf-render, make-video, kiểm tra máy, giọng đọc
samples/            kế hoạch và kịch bản mẫu; videos/ là các MP4 mẫu
references/, agents/  luật, mẫu kịch bản, caption, người chấm video (tuỳ chọn)
```
