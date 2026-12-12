# lam-video-ngan

English version: [README.en.md](README.en.md)

> `lam-video-ngan` = **làm video ngắn**.

Đây là một **skill cho [Claude Code](https://claude.com/claude-code)**: bạn chỉ cần nói với Claude
chủ đề, nó sẽ làm cả quy trình tạo một video dọc ngắn (TikTok / Reels / Shorts) theo kiểu
**"bắt đầu từ nỗi đau của người xem"**: tìm nỗi đau, kiểm chứng, viết kịch bản, đọc giọng, dựng video,
kiểm tra lỗi và viết caption.

![video mẫu](docs/sample.gif)

**Kết quả bạn nhận được:** một file MP4 dài khoảng 30-45 giây, khung 1080x1920, có giọng đọc, phụ đề,
chữ nằm trong vùng an toàn của TikTok / Reels (không bị nút bấm của app che), kèm caption để đăng.
Video mẫu ở trên được dựng từ file `samples/sample.script.json` chỉ bằng một lệnh.

Hướng dẫn dưới đây viết cho người **chưa từng dùng terminal**. Cứ làm lần lượt từng bước.

---

## Bạn cần gì trước

| Cần | Ghi chú | Cài ở đâu | Kiểm tra (gõ trong terminal) |
|---|---|---|---|
| Tài khoản Claude có Claude Code | Theo tài liệu của Anthropic: cần gói Pro, Max, Ultra, Team, Enterprise hoặc tài khoản Console. Gói miễn phí của claude.ai **không** có Claude Code. | [claude.ai](https://claude.ai) | (đăng nhập ở Bước 2) |
| Node.js bản 20 trở lên | Chạy phần dựng video | [nodejs.org](https://nodejs.org/en/download) | `node -v` (phải ra v20 trở lên) |
| ffmpeg (có kèm ffprobe) | Ghép hình và tiếng | [ffmpeg.org/download.html](https://ffmpeg.org/download.html) (Windows: `winget install Gyan.FFmpeg`; macOS: `brew install ffmpeg`) | `ffmpeg -version` và `ffprobe -version` |
| git | Tải skill về | [git-scm.com/downloads](https://git-scm.com/downloads) | `git --version` |
| ElevenLabs (không bắt buộc) | Giọng đọc trả phí, đẹp hơn. Mặc định skill dùng giọng miễn phí, không cần key. | [elevenlabs.io](https://elevenlabs.io) | |

Hệ điều hành theo tài liệu Claude Code: macOS 13 trở lên, Windows 10 (bản 1809) trở lên, Ubuntu 20.04 trở lên;
RAM 4 GB trở lên; cần Internet.

Lần dựng đầu tiên skill sẽ tự tải trình duyệt Chrome ẩn của Remotion (khoảng 130 MB), nên hãy để máy có mạng.

---

## Bước 1: Cài Claude Code

**Windows:** bấm `Win + X`, chọn **Windows PowerShell** (hoặc **Terminal**). Dòng lệnh phải bắt đầu bằng `PS C:\...`.
Dán lệnh sau rồi nhấn Enter (không cần chạy bằng quyền Administrator):

```powershell
irm https://claude.ai/install.ps1 | iex
```

Nếu bạn đang ở CMD (dòng lệnh không có chữ `PS`), dùng lệnh này:

```
curl -fsSL https://claude.ai/install.cmd -o install.cmd && install.cmd && del install.cmd
```

Cách khác trên Windows: `winget install Anthropic.ClaudeCode`.

**macOS / Linux:** mở Terminal (macOS: bấm `Cmd + Space`, gõ `Terminal`, Enter), dán:

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

(macOS cũng có thể dùng `brew install --cask claude-code`.)

Lệnh cài **không hiện tiến trình**, cứ để cửa sổ mở và chờ đến khi báo cài xong.
Sau đó **đóng terminal, mở một cửa sổ mới** và kiểm tra:

```
claude --version
```

Ra một số phiên bản (ví dụ `2.1.211 (Claude Code)`) là thành công. Nếu báo `claude` not found / not recognized,
xem mục Lỗi thường gặp bên dưới.

Trên Windows, tài liệu khuyên cài thêm [Git for Windows](https://git-scm.com/downloads/win) (không bắt buộc).
Bạn cần git để tải skill ở Bước 3 nên dù sao cũng nên cài.

> Không thích terminal? Claude Code cũng có ứng dụng Desktop cho macOS và Windows
> (xem [Desktop quickstart](https://code.claude.com/docs/en/desktop-quickstart.md)). Hướng dẫn này dùng terminal
> vì các lệnh cài skill gõ ở đó.

---

## Bước 2: Mở Claude Code và đăng nhập

1. Mở terminal (như Bước 1).
2. Gõ `claude` rồi nhấn Enter.
3. Lần đầu, Claude Code sẽ mở trình duyệt để bạn đăng nhập tài khoản Claude. Đăng nhập xong quay lại terminal.
4. Khi thấy màn hình chào và ô nhập tin nhắn là bạn đã vào Claude Code. Gõ tin nhắn rồi nhấn Enter để gửi.

Vài mẹo trong Claude Code: bạn không bấm chuột được trong terminal, dùng phím mũi tên; nhấn `Esc` để ngắt Claude
khi nó đang chạy; gõ `/help` để xem lệnh; gõ `exit` hoặc nhấn `Ctrl + D` hai lần để thoát.
Khi Claude hỏi quyền tạo hoặc sửa file, nhấn Enter để chọn **Yes**.

Mẹo: nên tạo sẵn một thư mục riêng cho video (ví dụ `video-cua-toi`), mở terminal rồi `cd` vào đó trước khi gõ `claude`.
Video sẽ được lưu trong thư mục này.

### Cách khác: dùng Claude Desktop, không cần terminal

Ứng dụng Claude Desktop (Windows 11 và macOS) có tab **Code**, chính là Claude Code bên trong app.
Theo tài liệu, phiên **Local** chạy trên máy bạn và tự nhận skill trong thư mục `~/.claude/skills`, giống hệt bản terminal.

1. Tải và cài Claude Desktop (link tải có trong tài liệu: https://code.claude.com/docs/en/desktop), đăng nhập.
2. Bấm tab **Code**, chọn phiên **Local**, chọn thư mục để lưu video (ví dụ `video-cua-toi`).
3. Cài Node.js, ffmpeg và git (mục "Bạn cần gì trước"). Trên Windows: Claude Desktop **không đọc cấu hình PowerShell**,
   nên phải thêm Node.js và ffmpeg vào biến môi trường PATH của Windows (Settings → System → About → Advanced system settings
   → Environment Variables), rồi **tắt hẳn** Claude Desktop và mở lại.
4. Cài skill: không cần mở terminal, bạn nhắn thẳng trong tab Code, ví dụ:
   `Cài skill từ https://github.com/butterngo/lam-video-ngan vào thư mục skill cá nhân ~/.claude/skills/lam-video-ngan rồi chạy npm run setup trong đó`.
   Claude sẽ xin phép trước khi chạy từng lệnh, bạn đọc rồi bấm cho phép.
5. Kiểm tra bằng `/skills` (Bước 4) và dùng như Bước 5.

Lưu ý:
- Để chế độ quyền ở **Manual** hoặc **Accept edits** (Claude hỏi trước khi chạy lệnh). Đừng dùng chế độ bỏ qua quyền.
- **Không** dùng được bằng cách tải skill lên phần chat thường (claude.ai hoặc tab Chat): phần đó chạy trong máy ảo của
  Anthropic, giới hạn file 30 MB, không có ffmpeg và mạng bị giới hạn nên giọng đọc miễn phí không chạy.
- Tài liệu chưa ghi rõ gói Free có dùng được tab Code hay không. Hãy mở tab Code trong app để xem tài khoản của bạn có được không.

---

## Bước 3: Cài skill

Theo tài liệu, skill cá nhân nằm ở `~/.claude/skills/<tên-skill>/SKILL.md` và dùng được ở mọi dự án trên máy.
Ở đây `~` là thư mục người dùng của bạn. Repo này chính là thư mục skill (có sẵn `SKILL.md` ở gốc),
nên chỉ cần tải về đúng chỗ đó. Gõ các lệnh dưới đây trong terminal (thoát Claude Code trước bằng `exit`, hoặc mở thêm một cửa sổ terminal).

Địa chỉ repo: https://github.com/butterngo/lam-video-ngan

### Windows (PowerShell)

```powershell
# 3a. Tải skill vào thư mục skill cá nhân
git clone https://github.com/butterngo/lam-video-ngan "$HOME\.claude\skills\lam-video-ngan"

# 3b. Cài thư viện dựng video (lệnh này tự cài cả phần template)
cd "$HOME\.claude\skills\lam-video-ngan"
npm run setup

# 3c. (Nên làm) cài thêm "người kiểm duyệt độc lập"
New-Item -ItemType Directory -Force "$HOME\.claude\agents"
Copy-Item agents\video-reviewer.md "$HOME\.claude\agents\"
```

### macOS / Linux

```bash
# 3a. Tải skill vào thư mục skill cá nhân
git clone https://github.com/butterngo/lam-video-ngan ~/.claude/skills/lam-video-ngan

# 3b. Cài thư viện dựng video
cd ~/.claude/skills/lam-video-ngan
npm run setup

# 3c. (Nên làm) cài thêm "người kiểm duyệt độc lập"
mkdir -p ~/.claude/agents
cp agents/video-reviewer.md ~/.claude/agents/
```

Ghi chú: `npm run setup` chạy mất khoảng vài chục giây tùy mạng.
Nếu muốn skill chỉ dùng trong một dự án, bạn có thể clone vào `.claude/skills/lam-video-ngan` bên trong thư mục dự án đó
(tài liệu gọi là skill dự án); cách làm giống hệt, chỉ khác chỗ để.

---

## Bước 4: Kiểm tra Claude đã nhận skill

Mở Claude Code (Bước 2) rồi gõ:

```
/skills
```

Danh sách skill hiện ra, bạn phải thấy `lam-video-ngan`. Theo tài liệu, Claude Code theo dõi thư mục skill nên
skill mới thêm sẽ có hiệu lực ngay; nếu chưa thấy, gõ `/reload-skills`, hoặc thoát và mở lại `claude`.

---

## Bước 5: Dùng skill

Trong Claude Code, hãy mô tả việc bạn muốn bằng tiếng Việt thường ngày. Ví dụ:

```
Làm video ngắn về: AI trả lời dài dòng
```

Hoặc gọi thẳng skill bằng tên: gõ `/lam-video-ngan` rồi viết chủ đề (theo tài liệu, skill được dùng khi mô tả khớp
yêu cầu của bạn, hoặc khi bạn gõ `/tên-skill`).

Claude sẽ đi lần lượt qua các bước dưới đây, không bỏ bước nào. Nó sẽ hỏi bạn khi cần quyết định:

1. **Nỗi đau:** nêu rõ người xem đang khổ ở đâu, kèm bằng chứng.
2. **Ba câu hỏi:** video nói về gì và giá trị là gì, nguồn nào đáng tin, vì sao người xem sẽ thích và theo dõi.
3. **Cổng giá trị:** chấm điểm ý tưởng; chưa đủ 9 điểm ở mọi mục thì chưa dựng gì.
4. **Kịch bản:** lời đọc gồm các cảnh, tối đa 45 giây.
5. **Giọng đọc:** mặc định là giọng miễn phí; muốn đổi giọng xem mục bên dưới.
6. **Dựng video:** chạy `scripts/make-video.mjs` (giọng, thời gian từng từ, phụ đề, dựng, ghép).
7. **Kiểm tra máy:** chữ có nằm trong vùng an toàn TikTok / Reels không, bố cục có lệch không, file có đạt không.
8. **Người kiểm duyệt độc lập** (nếu bạn đã cài ở Bước 3c) xem lại video.
9. **Bản cuối:** chỉ xuất sau khi bạn đồng ý.
10. **Caption:** viết sẵn để bạn dán khi đăng.

**File video nằm ở đâu?** Trong thư mục `out/` của skill, ví dụ `out/<tên-video>.mp4`
(bạn có thể nhờ Claude chép sang chỗ khác, ví dụ "chép video ra Desktop").

**Thử nhanh không cần Claude** (để biết máy đã sẵn sàng): trong thư mục skill, gõ

```
npm run render:sample
```

Lệnh này dựng video mẫu 3 cảnh ra `out/sample.mp4`. Trong lần thử của mình (video mẫu dài khoảng 15 giây),
máy mất khoảng nửa phút. Video thật dài hơn nên lâu hơn.
Video mẫu tiếng Việt: `node scripts/make-video.mjs samples/sample-vi.script.json out/sample-vi`.

---

## Đổi giọng đọc

- **Mặc định, miễn phí:** giọng thần kinh của Microsoft Edge qua thư viện [msedge-tts](https://www.npmjs.com/package/msedge-tts),
  không cần key. Xem danh sách giọng tiếng Việt: `node scripts/tts_edge.mjs --voices vi`.
  Nếu dịch vụ không trả về thời gian từng từ, skill tự ước lượng (sai khoảng 150 ms) và báo cho bạn biết.
- **Tùy chọn, trả phí:** ElevenLabs qua `scripts/tts_elevenlabs.mjs`. Key chỉ đọc từ biến môi trường, **không bao giờ ghi vào file**.
  (Phần này viết theo tài liệu API của dịch vụ, chưa được thử với key thật.)
- **Bảng phát âm:** sửa file `references/pronunciations.md` khi giọng đọc sai một từ (ví dụ từ tiếng Anh).
  Lời đọc sẽ được viết lại cho đúng cách đọc, còn chữ trên màn hình giữ nguyên.

| Biến môi trường | Dùng ở | Ý nghĩa |
|---|---|---|
| `ELEVENLABS_API_KEY` | `scripts/tts_elevenlabs.mjs` | key ElevenLabs của bạn (không bắt buộc) |
| `ELEVENLABS_VOICE_ID` | như trên | mã giọng (hoặc truyền `--voice`) |
| `ELEVENLABS_MODEL` | như trên | mặc định `eleven_multilingual_v2` |
| `LVN_EDGE_VOICE` | `scripts/tts_edge.mjs` | tên giọng Edge mặc định |
| `FFMPEG`, `FFPROBE` | các script | đường dẫn khi ffmpeg không nằm trong PATH |
| `LVN_WHISPER`, `LVN_WHISPER_MODEL` | `template/tools/review-pack.mjs` | whisper.cpp và model để người kiểm duyệt nghe lại lời (hoặc dùng `--no-transcript`) |

Cách đặt biến môi trường cho phiên terminal hiện tại: Windows PowerShell `$env:ELEVENLABS_API_KEY="..."`;
macOS/Linux `export ELEVENLABS_API_KEY="..."`.

## Luật mặc định của skill

Chi tiết trong `references/rules.md`: lời đọc **tối đa 45 giây** (cổng cứng, vượt là dừng); câu đầu phải nói
thẳng nỗi đau hoặc lợi ích; có một **mẹo copy được ngay** và lời kêu gọi lưu video; nói thẳng với người đang lướt;
xem 2-3 video hàng đầu cùng chủ đề trước khi viết; chữ luôn nằm trong vùng an toàn TikTok / Reels.

## Lỗi thường gặp

- **`claude` not found / not recognized:** thư mục cài chưa nằm trong PATH. Đóng terminal, mở cửa sổ mới.
  Nếu vẫn lỗi: Windows chạy trong PowerShell
  `[Environment]::SetEnvironmentVariable('PATH', "$([Environment]::GetEnvironmentVariable('PATH','User'));$env:USERPROFILE\.local\bin", 'User')`;
  macOS/Linux thêm `export PATH="$HOME/.local/bin:$PATH"` vào `~/.zshrc` (hoặc `~/.bashrc`). Chi tiết:
  [Troubleshoot installation](https://code.claude.com/docs/en/troubleshoot-install.md).
- **`irm is not recognized`:** bạn đang ở CMD, hãy mở PowerShell (hoặc dùng lệnh CMD ở Bước 1).
- **`ffmpeg` / `ffprobe` not found:** cài ffmpeg (bảng "Bạn cần gì trước"), mở terminal mới rồi thử `ffmpeg -version`.
  Nếu ffmpeg nằm chỗ khác, đặt biến `FFMPEG` và `FFPROBE` trỏ tới file.
- **Giọng đọc bị rớt kết nối, không có thời gian từng từ:** dịch vụ giọng miễn phí không phải lúc nào cũng trả đủ dữ liệu.
  Skill sẽ dùng thời gian ước lượng (lệch khoảng 150 ms) và báo trong kết quả; bạn có thể chạy lại.
- **Thiếu `node_modules` / lỗi "Cannot find module":** chạy lại `npm run setup` trong thư mục skill.
- **Dựng lần đầu chậm:** skill đang tải Chrome ẩn của Remotion (khoảng 130 MB). Lần sau nhanh hơn.
- **`/skills` không thấy `lam-video-ngan`:** kiểm tra đúng đường dẫn `~/.claude/skills/lam-video-ngan/SKILL.md`
  (file `SKILL.md` phải nằm ngay trong thư mục đó, không phải thư mục lồng thêm một cấp), rồi gõ `/reload-skills`.

## Trong repo có gì

| Đường dẫn | Nội dung |
|---|---|
| `SKILL.md` | bản thân skill: luật mặc định và các bước theo thứ tự |
| `scripts/` | `make-video.mjs` (chạy cả quy trình), `tts_edge.mjs`, `tts_elevenlabs.mjs`, `build_props.mjs`, `render.mjs`, `check-video.mjs` |
| `template/` | dự án Remotion (các kiểu cảnh, giao diện, vùng an toàn) và công cụ kiểm tra |
| `references/` | luật, nghiên cứu nỗi đau, ba câu hỏi, cổng giá trị, định dạng kịch bản, caption, phát âm |
| `agents/video-reviewer.md` | người kiểm duyệt độc lập |
| `samples/` | hai kịch bản mẫu (tiếng Anh và tiếng Việt) |

## Giấy phép và ghi công

MIT, xem `LICENSE`. Font: SIL OFL (`template/public/fonts`). Emoji: Fluent Emoji 3D, MIT, Microsoft
(`template/public/emoji/CREDITS.md`).

## Nguồn

Các bước cài đặt và dùng Claude Code ở trên dựa trên tài liệu chính thức của Anthropic:

- Cài đặt, yêu cầu hệ thống, đăng nhập: https://code.claude.com/docs/en/setup
- Hướng dẫn terminal cho người mới: https://code.claude.com/docs/en/terminal-guide
- Skill (vị trí thư mục, cách gọi, `/skills`, `/reload-skills`): https://code.claude.com/docs/en/skills
- Xử lý lỗi cài đặt: https://code.claude.com/docs/en/troubleshoot-install.md
- Claude Desktop (tab Code, phiên Local, PATH trên Windows): https://code.claude.com/docs/en/desktop
- Skill trong phần chat claude.ai: https://support.claude.com/en/articles/12512180-using-skills-in-claude
- Giới hạn máy ảo của phần chat (mạng, 30 MB): https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude
