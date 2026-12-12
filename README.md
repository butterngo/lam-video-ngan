# lam-video-ngan

English version: [README.en.md](README.en.md)

> `lam-video-ngan` = **làm video ngắn**.

Đây là một **skill cho Claude Code**: bạn chỉ cần nói với Claude chủ đề, nó sẽ làm cả quy trình tạo một
video dọc ngắn (TikTok / Reels / Shorts) theo kiểu **"bắt đầu từ nỗi đau của người xem"**: tìm nỗi đau,
kiểm chứng, viết kịch bản, đọc giọng, dựng video, kiểm tra lỗi và viết caption.

![video mẫu](docs/sample.gif)

**Kết quả bạn nhận được:** một file MP4 dài khoảng 30-45 giây, khung 1080x1920, có giọng đọc, phụ đề,
chữ nằm trong vùng an toàn của TikTok / Reels (không bị nút bấm của app che), kèm caption để đăng.
Video mẫu ở trên được dựng từ file `samples/sample.script.json` chỉ bằng một lệnh.

Hướng dẫn này viết cho người **không biết lập trình và chưa từng mở terminal**. Bạn dùng **ứng dụng
Claude Desktop, tab Code**, chỉ bấm chuột và dán tin nhắn. Ai quen dòng lệnh thì xem mục
"Dùng bằng terminal" gần cuối.

## Bạn cần gì trước

- **Tài khoản Claude có gói trả phí.** Theo tài liệu, tab Code cần gói Pro, Max, Ultra, Team hoặc Enterprise
  ([Get started with the desktop app](https://code.claude.com/docs/en/desktop-quickstart)). Tài liệu Claude Code
  còn ghi rõ gói miễn phí của claude.ai không có Claude Code ([setup](https://code.claude.com/docs/en/setup#authenticate)).
  Tài liệu Desktop không nhắc riêng tới gói Free; nếu bạn bấm tab Code mà hiện lời mời nâng cấp thì tài khoản của
  bạn chưa dùng được.
- **Máy Windows hoặc Mac, có Internet.** Tài liệu Claude Code ghi: macOS 13 trở lên, Windows 10 (bản 1809) trở lên, RAM 4 GB trở lên.
- Ba phần mềm nhỏ mà skill dùng để dựng video: **Node.js**, **git**, **ffmpeg**. Bạn không cần hiểu chúng là gì,
  chỉ cần cài (hướng dẫn ngay dưới). Tab Code của app đã có sẵn Claude Code, nên **không** phải cài Claude Code
  riêng ([quickstart](https://code.claude.com/docs/en/desktop-quickstart)).
- Lần dựng đầu tiên skill tự tải một trình duyệt Chrome ẩn của Remotion (khoảng 130 MB), nên để máy có mạng.
- ElevenLabs (giọng trả phí, không bắt buộc). Mặc định skill dùng giọng miễn phí, không cần key.

Chọn đúng phần cho máy của bạn: **[Windows](#windows)** hoặc **[macOS](#macos)**.

---

### Windows

#### W1. Cài Claude Desktop, đăng nhập, mở tab Code

1. Mở trình duyệt, vào https://claude.ai/claude-code/desktop-download?platform=win (link tải Windows trong tài liệu). Chọn bản x64
   (hoặc ARM64 nếu máy dùng chip ARM). Chạy file vừa tải.
2. Mở **Claude** từ menu Start, đăng nhập bằng tài khoản Claude của bạn. Nếu có thông báo đăng nhập trên web, làm xong rồi khởi động lại app.
3. Ở thanh bên trái, bấm tab **Code**. (Nếu thanh bên chỉ hiện biểu tượng, đưa chuột lên từng biểu tượng để xem tên.)
4. Ngay dưới ô nhập tin nhắn có một hàng điều khiển. Bấm ô đầu tiên (chọn môi trường), chọn mục trên cùng trong nhóm **Local**
   (chạy ngay trên máy bạn).
5. Bên cạnh đó, bấm ô chọn thư mục dự án, chọn **Open folder...** và chọn (hoặc tạo trước bằng File Explorer) một thư mục
   để chứa video, ví dụ `Documents\video-cua-toi`. Video của bạn sẽ nằm trong thư mục này.

#### W2. Cài ba phần mềm: Node.js, git, ffmpeg

Có **hai cách**. Cách A dễ nhất (để Claude làm giúp, bạn chỉ bấm cho phép). Cách B là tự cài.

**Cách A, nhờ Claude trong tab Code (khuyên dùng).** Gõ vào ô nhập tin nhắn:

```
Kiểm tra giúp tôi node, npm, git và ffmpeg trên máy này đã cài chưa. Cái nào thiếu thì hướng dẫn tôi cài bằng winget, hỏi tôi trước khi chạy lệnh.
```

Claude sẽ chạy kiểm tra rồi báo cái nào thiếu. Với mỗi lệnh cài (ví dụ `winget install OpenJS.NodeJS.LTS`, `winget install Git.Git`,
`winget install Gyan.FFmpeg`), Claude hiện hộp xin phép: **đọc kỹ rồi bấm cho phép**. Windows có thể hiện thêm hộp hỏi
"Bạn có muốn cho ứng dụng này thay đổi thiết bị không?": chọn **Yes**.
Làm xong, **bắt buộc** làm bước "Thoát hẳn và mở lại" ngay bên dưới.

**Cách B, tự cài bằng trình cài đặt chính thức.**

1. **Node.js:** vào https://nodejs.org/en/download, tải bản **LTS** cho Windows (file `.msi`), chạy và bấm Next đến hết,
   giữ nguyên tùy chọn thêm vào PATH.
2. **git:** vào https://git-scm.com/downloads/win, tải và chạy file cài, bấm Next đến hết.
3. **ffmpeg:** vào https://ffmpeg.org/download.html, mục Windows, chọn một trong các nguồn build được liệt kê
   (ví dụ gyan.dev), tải bản `release essentials` (file `.zip`). Giải nén vào `C:\ffmpeg` sao cho có file `C:\ffmpeg\bin\ffmpeg.exe`.
   Rồi **thêm vào PATH** (PATH là danh sách thư mục mà Windows tìm chương trình):
   1. Bấm nút Start, gõ **environment variables**, chọn **Edit the system environment variables** (Chỉnh sửa biến môi trường hệ thống).
      Hoặc đi theo Settings, System, About, Advanced system settings.
   2. Trong hộp **System Properties**, bấm nút **Environment Variables...** (ở dưới cùng).
   3. Ở khung trên (**User variables**), bấm dòng **Path**, rồi bấm **Edit...**.
   4. Bấm **New**, dán `C:\ffmpeg\bin`, bấm **OK**.
   5. Bấm **OK** hai lần nữa để đóng các hộp còn lại.

**Thoát hẳn Claude Desktop và mở lại (bắt buộc sau khi cài hoặc sửa PATH).** Tài liệu Desktop ghi: *"On Windows, Desktop
doesn't read PowerShell profiles, so set PATH in your user or system environment variables, then quit and reopen Desktop."*
Bấm X ở góc cửa sổ **chưa** thoát hẳn. Hãy: nhìn góc dưới bên phải màn hình, bấm mũi tên **^** (biểu tượng ẩn), chuột phải vào biểu
tượng Claude, chọn **Quit**. Rồi mở lại Claude từ menu Start, vào tab Code, chọn lại thư mục.
(Nếu không thấy biểu tượng Claude ở khay, mở **Task Manager**, tìm Claude, bấm **End task**.)

**Kiểm tra (dán vào tab Code, không cần terminal):**

```
Kiểm tra giúp tôi node, npm, git và ffmpeg đã cài chưa, cho tôi biết phiên bản.
```

Cần thấy cả bốn có số phiên bản (Node từ v20 trở lên). Thiếu cái nào thì xem "Lỗi thường gặp" bên dưới.

#### W3. Cài skill bằng cách nhờ Claude

Dán tin nhắn này vào tab Code:

```
Cài skill làm video ngắn từ https://github.com/butterngo/lam-video-ngan vào thư mục skill cá nhân của tôi (thư mục .claude\skills\lam-video-ngan trong thư mục người dùng). Dùng git clone, rồi vào thư mục đó chạy npm run setup, rồi npm run check, và chép agents\video-reviewer.md sang thư mục .claude\agents. Hỏi tôi trước khi chạy từng lệnh.
```

Bạn sẽ thấy Claude xin phép lần lượt cho từng lệnh: `git clone`, `npm run setup`, `npm run check`, và chép một file.
Vì thư mục `.claude` nằm ngoài thư mục video của bạn, Claude có thể hỏi thêm quyền truy cập thư mục đó; hãy cho phép
**đúng thư mục này** (mức độ hộp thoại chính xác phụ thuộc phiên bản app, tài liệu không mô tả chi tiết). Nếu không
chắc một lệnh, đừng cho phép và hỏi lại Claude "lệnh này làm gì?". `npm run setup` mất khoảng vài chục giây tùy mạng.

Lý do dùng thư mục `.claude\skills`: tài liệu Desktop ghi *"Local sessions load your personal skills from ~/.claude/skills/"*
và tài liệu skill ghi skill cá nhân nằm ở `~/.claude/skills/<tên-skill>/SKILL.md` (`~` là thư mục người dùng, ví dụ `C:\Users\TênBạn`).

#### W4. Kiểm tra skill đã được nhận

Gõ `/skills` vào ô tin nhắn rồi Enter (hoặc bấm nút **+**, chọn **Slash commands**). Phải thấy `lam-video-ngan` trong danh sách.
Chưa thấy thì gõ `/reload-skills`.

#### W5. Làm video đầu tiên

Dán vào tab Code (đổi chủ đề tùy ý):

```
Làm video ngắn về: AI trả lời dài dòng
```

Hoặc gõ `/lam-video-ngan` rồi viết chủ đề. Việc đầu tiên skill làm là kiểm tra máy (Node, git, ffmpeg); thiếu gì nó sẽ nói bằng tiếng
Việt và chỉ cài khi bạn đồng ý. Sau đó nó đi qua các bước ở mục "Skill làm gì" bên dưới và hỏi bạn khi cần quyết định.
**File video nằm ở đâu?** Trong thư mục `out` của skill, ví dụ `C:\Users\TênBạn\.claude\skills\lam-video-ngan\out\<tên-video>.mp4`.
Bạn chỉ cần nhắn: `Chép video vừa làm ra thư mục dự án của tôi` để dễ tìm.
**Mất bao lâu?** Trong lần thử của mình, dựng video mẫu 3 cảnh dài khoảng 15 giây mất khoảng nửa phút trên máy tính cá nhân
(chỉ tính phần dựng, chưa tính thời gian trò chuyện với Claude). Video thật dài hơn nên lâu hơn; mình chưa đo con số cụ thể.

---

### macOS

#### M1. Cài Claude Desktop, đăng nhập, mở tab Code

1. Mở trình duyệt, vào https://claude.ai/claude-code/desktop-download?platform=mac (bản chung cho Mac Intel và Apple Silicon), mở file tải về và kéo **Claude**
   vào thư mục **Applications**.
2. Mở **Claude** từ Launchpad hoặc Applications, đăng nhập bằng tài khoản Claude.
3. Ở thanh bên trái, bấm tab **Code** (đưa chuột lên biểu tượng để xem tên).
4. Ở hàng dưới ô nhập tin nhắn, bấm ô đầu tiên (môi trường), chọn mục trên cùng trong nhóm **Local**.
5. Bấm ô thư mục bên cạnh, chọn **Open folder...**, chọn (hoặc tạo trước bằng Finder) một thư mục để chứa video, ví dụ `Documents/video-cua-toi`.

#### M2. Cài ba phần mềm: Node.js, git, ffmpeg

**Cách A, nhờ Claude trong tab Code.** Dán:

```
Kiểm tra giúp tôi node, npm, git và ffmpeg trên máy này đã cài chưa. Cái nào thiếu thì hướng dẫn tôi cài, hỏi tôi trước khi chạy lệnh.
```

Claude sẽ báo cái nào thiếu và đề nghị lệnh cài (ví dụ `brew install node`, `brew install ffmpeg`, `xcode-select --install`);
bạn đọc rồi bấm cho phép. **Lưu ý:** `brew` là Homebrew, một công cụ cài phần mềm, và máy bạn có thể chưa có. Cài Homebrew
cần nhập mật khẩu máy Mac mà Claude không gõ thay bạn được: làm theo trang https://brew.sh (trang này có đúng một dòng lệnh để dán vào
ứng dụng **Terminal**, mở bằng Cmd+Space rồi gõ Terminal). Đây là lần duy nhất bạn phải dùng Terminal. Nếu ngại,
dùng cách B cho Node.js và git, còn ffmpeg thì cần Homebrew (hoặc nhờ người quen cài giúp).

**Cách B, tự cài.**

1. **Node.js:** https://nodejs.org/en/download, tải bản **LTS** cho macOS (file `.pkg`), mở và bấm Continue đến hết.
2. **git:** theo tài liệu Desktop, phần lớn Mac đã có sẵn git. Nếu chưa, nhờ Claude chạy `xcode-select --install`: một hộp thoại của macOS hiện ra, bấm **Install**
   (cài Xcode Command Line Tools, kèm git, mất vài phút).
3. **ffmpeg:** cài Homebrew (https://brew.sh) rồi nhờ Claude chạy `brew install ffmpeg` (ffprobe đi kèm).

**Thoát hẳn Claude Desktop và mở lại (bắt buộc sau khi cài).** Bấm vào Claude, nhấn **Cmd + Q** (đóng cửa sổ bằng nút đỏ **chưa** thoát hẳn). Mở lại Claude,
vào tab Code, chọn lại thư mục. Lý do: tài liệu ghi *"restart the desktop app to reload environment variables"* khi Claude không thấy `npm`, `node`
(https://code.claude.com/docs/en/desktop#troubleshooting). Ngoài ra Homebrew thường cần được thêm vào cấu hình shell của bạn (trình cài
Homebrew in ra hướng dẫn việc này ở cuối); nếu sau khi mở lại mà Claude vẫn báo không thấy `ffmpeg`, nhờ Claude: "Tìm xem ffmpeg nằm ở đâu và sửa cấu hình để app thấy nó."

**Kiểm tra (dán vào tab Code):**

```
Kiểm tra giúp tôi node, npm, git và ffmpeg đã cài chưa, cho tôi biết phiên bản.
```

#### M3. Cài skill bằng cách nhờ Claude

```
Cài skill làm video ngắn từ https://github.com/butterngo/lam-video-ngan vào thư mục skill cá nhân của tôi (~/.claude/skills/lam-video-ngan). Dùng git clone, rồi vào thư mục đó chạy npm run setup, rồi npm run check, và chép agents/video-reviewer.md sang ~/.claude/agents/. Hỏi tôi trước khi chạy từng lệnh.
```

Bạn sẽ thấy Claude xin phép từng lệnh (`git clone`, `npm run setup`, `npm run check`, chép file). Thư mục `~/.claude` nằm ngoài thư mục video, nên Claude có thể
hỏi thêm quyền truy cập; hãy cho phép đúng thư mục này. macOS cũng có thể hỏi quyền truy cập Documents / Desktop / Downloads cho app Claude: cho phép thư mục bạn chọn ở M1.

#### M4. Kiểm tra skill

Gõ `/skills` rồi Enter (hoặc bấm **+**, chọn **Slash commands**). Phải thấy `lam-video-ngan`; chưa thấy thì gõ `/reload-skills`.

#### M5. Làm video đầu tiên

Giống Windows (W5): dán `Làm video ngắn về: AI trả lời dài dòng`. File video nằm trong thư mục `out` của skill
(`~/.claude/skills/lam-video-ngan/out/<tên-video>.mp4`); nhắn `Chép video vừa làm ra thư mục dự án của tôi` để dễ tìm.
Thời gian: video mẫu 15 giây dựng khoảng nửa phút trong lần thử trên Windows của mình; chưa đo trên Mac.

---

## Chế độ quyền (permission mode) và những thứ không dùng được

- Hàng dưới ô nhập tin nhắn có ô chọn chế độ quyền. Theo tài liệu: **Manual** (Claude hỏi trước khi sửa file hoặc chạy lệnh) và
  **Accept edits** (tự nhận các chỉnh sửa file). Hãy dùng **Manual** (an toàn nhất) hoặc **Accept edits**.
  **Đừng dùng Bypass permissions** (bỏ qua mọi câu hỏi) khi bạn chưa hiểu từng lệnh. Nguồn: https://code.claude.com/docs/en/desktop#choose-a-permission-mode
- **Không** dùng được bằng cách tải skill lên tab **Chat** hay lên claude.ai: phần đó chạy trong máy ảo của Anthropic, giới hạn
  file 30 MB, không có ffmpeg, mạng bị giới hạn nên giọng đọc miễn phí không chạy. Tài liệu skill ghi tab Cowork và phiên cloud cũng
  **không** đọc `~/.claude/skills` trên máy bạn, chỉ phiên **Local** mới đọc. Hãy luôn dùng tab **Code** với môi trường **Local**.
  Nguồn: https://code.claude.com/docs/en/skills ,
  https://support.claude.com/en/articles/12512180-using-skills-in-claude ,
  https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude

## Skill làm gì (10 bước, không bỏ bước nào)

Trước hết skill **kiểm tra môi trường** (Bước 0: node, npm, git, ffmpeg, thư viện đã cài chưa; thiếu thì nói cách sửa theo Windows hoặc Mac và chỉ cài khi bạn đồng ý). Sau đó:

1. **Nỗi đau:** nêu rõ người xem đang khổ ở đâu, kèm bằng chứng.
2. **Ba câu hỏi:** video nói về gì và giá trị là gì, nguồn nào đáng tin, vì sao người xem sẽ thích và theo dõi.
3. **Cổng giá trị:** chấm điểm ý tưởng; chưa đủ 9 điểm ở mọi mục thì chưa dựng gì.
4. **Kịch bản:** lời đọc gồm các cảnh, tối đa 45 giây.
5. **Giọng đọc:** mặc định là giọng miễn phí; muốn đổi giọng xem mục bên dưới.
6. **Dựng video:** chạy `scripts/make-video.mjs` (giọng, thời gian từng từ, phụ đề, dựng, ghép).
7. **Kiểm tra máy:** chữ có nằm trong vùng an toàn TikTok / Reels không, bố cục có lệch không, file có đạt không.
8. **Người kiểm duyệt độc lập** (nếu đã chép `video-reviewer.md` ở bước cài skill) xem lại video.
9. **Bản cuối:** chỉ xuất sau khi bạn đồng ý.
10. **Caption:** viết sẵn để bạn dán khi đăng.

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

**Trong Claude Desktop (tab Code):**

- **"node is not recognized" / "npm is not recognized" / "command not found: node" (Claude không thấy Node, git hay ffmpeg):**
  phần mềm chưa cài, hoặc app chưa nhận PATH mới. Windows: kiểm tra lại bước thêm PATH (W2), rồi **thoát hẳn** Claude Desktop
  (biểu tượng khay hệ thống, chuột phải, Quit) và mở lại. macOS: **Cmd + Q** rồi mở lại. Tài liệu: *"restart the desktop app to reload environment variables"*.
  Nhờ Claude: "Chạy npm run check trong thư mục skill và nói tôi biết thiếu gì."
- **"ffmpeg" / "ffprobe" not found:** cài ffmpeg (Windows: `winget install Gyan.FFmpeg` hoặc thêm `C:\ffmpeg\bin` vào PATH như W2; macOS: `brew install ffmpeg`),
  rồi thoát hẳn và mở lại Claude Desktop. Nếu ffmpeg nằm chỗ khác, đặt biến `FFMPEG` và `FFPROBE` trỏ tới file.
- **`/skills` không thấy `lam-video-ngan`:** kiểm tra file nằm đúng `.claude/skills/lam-video-ngan/SKILL.md` trong thư mục người dùng
  (`SKILL.md` phải nằm ngay trong thư mục đó, không phải lồng thêm một cấp, ví dụ không phải `lam-video-ngan/lam-video-ngan/SKILL.md`),
  rồi gõ `/reload-skills`; vẫn không được thì thoát hẳn và mở lại app. Chắc chắn bạn đang ở phiên **Local** của tab Code, không phải Cloud hay Chat.
- **Bấm tab Code mà không có, hoặc hiện lời mời nâng cấp:** tài liệu Desktop chỉ ghi các gói Pro, Max, Ultra, Team, Enterprise, và tài liệu cài đặt ghi gói miễn phí không có Claude Code.
  Tài liệu **không** nói rõ gói Free có tab Code hay không trong app, nên hãy mở app và xem tài khoản của bạn có được không. Lỗi 403: https://code.claude.com/docs/en/desktop#403-or-authentication-errors-in-the-code-tab
- **"Git is required":** cài git (Windows: https://git-scm.com/downloads/win), rồi mở lại app.
- **Giọng đọc bị rớt kết nối, không có thời gian từng từ:** dịch vụ giọng miễn phí không phải lúc nào cũng trả đủ dữ liệu.
  Skill sẽ dùng thời gian ước lượng (lệch khoảng 150 ms) và báo trong kết quả; bạn có thể chạy lại.
- **Thiếu `node_modules` / lỗi "Cannot find module":** nhờ Claude chạy lại `npm run setup` trong thư mục skill.
- **Dựng lần đầu chậm:** skill đang tải Chrome ẩn của Remotion (khoảng 130 MB). Lần sau nhanh hơn.

**Khi dùng terminal:**

- **`claude` not found / not recognized:** thư mục cài chưa nằm trong PATH. Đóng terminal, mở cửa sổ mới. Chi tiết:
  [Troubleshoot installation](https://code.claude.com/docs/en/troubleshoot-install.md).
- **`irm is not recognized`:** bạn đang ở CMD, hãy mở PowerShell.

## Dùng bằng terminal (cho người quen dòng lệnh)

Cài Claude Code CLI ([setup](https://code.claude.com/docs/en/setup)):

- Windows PowerShell (dòng lệnh bắt đầu bằng `PS C:\...`): `irm https://claude.ai/install.ps1 | iex`; hoặc `winget install Anthropic.ClaudeCode`.
- macOS / Linux: `curl -fsSL https://claude.ai/install.sh | bash`; hoặc `brew install --cask claude-code`.

Rồi đóng terminal, mở cửa sổ mới, `claude --version` ra số phiên bản là xong. Gõ `claude` để đăng nhập (trình duyệt sẽ mở ra).
Cần Node.js 20+, git, ffmpeg và ffprobe (xem W2 / M2 ở trên).

Cài skill (skill cá nhân, dùng ở mọi dự án):

```powershell
# Windows PowerShell
git clone https://github.com/butterngo/lam-video-ngan "$HOME\.claude\skills\lam-video-ngan"
cd "$HOME\.claude\skills\lam-video-ngan"
npm run setup
npm run check
New-Item -ItemType Directory -Force "$HOME\.claude\agents"
Copy-Item agents\video-reviewer.md "$HOME\.claude\agents\"
```

```bash
# macOS / Linux
git clone https://github.com/butterngo/lam-video-ngan ~/.claude/skills/lam-video-ngan
cd ~/.claude/skills/lam-video-ngan
npm run setup
npm run check
mkdir -p ~/.claude/agents && cp agents/video-reviewer.md ~/.claude/agents/
```

Muốn skill chỉ dùng trong một dự án: clone vào `.claude/skills/lam-video-ngan` bên trong dự án đó.
Mở `claude`, gõ `/skills` (thấy `lam-video-ngan`, hoặc `/reload-skills`), rồi `Làm video ngắn về: ...`.
Trong terminal, nhấn Enter để chọn Yes khi Claude hỏi quyền; `Esc` để ngắt; `/help` để xem lệnh.

**Chạy thử không cần Claude** (để biết máy đã sẵn sàng), trong thư mục skill:

```
npm run check            # kiểm tra node, npm, git, ffmpeg, thư viện: PASS/FAIL kèm gợi ý theo hệ điều hành
npm test                 # test của công cụ kiểm tra
npm run render:sample    # dựng video mẫu 3 cảnh ra out/sample.mp4
node scripts/make-video.mjs samples/sample-vi.script.json out/sample-vi   # mẫu tiếng Việt
```

Dựng video mẫu (dài khoảng 15 giây) mất khoảng nửa phút trong lần thử của mình.

## Trong repo có gì

| Đường dẫn | Nội dung |
|---|---|
| `SKILL.md` | bản thân skill: luật mặc định và các bước theo thứ tự |
| `scripts/` | `make-video.mjs` (chạy cả quy trình), `check-env.mjs` (kiểm tra môi trường), `tts_edge.mjs`, `tts_elevenlabs.mjs`, `build_props.mjs`, `render.mjs`, `check-video.mjs` |
| `template/` | dự án Remotion (các kiểu cảnh, giao diện, vùng an toàn) và công cụ kiểm tra |
| `references/` | luật, nghiên cứu nỗi đau, ba câu hỏi, cổng giá trị, định dạng kịch bản, caption, phát âm |
| `agents/video-reviewer.md` | người kiểm duyệt độc lập |
| `samples/` | hai kịch bản mẫu (tiếng Anh và tiếng Việt) |

## Giấy phép và ghi công

MIT, xem `LICENSE`. Font: SIL OFL (`template/public/fonts`). Emoji: Fluent Emoji 3D, MIT, Microsoft
(`template/public/emoji/CREDITS.md`).

## Nguồn

Các bước dựa trên tài liệu chính thức của Anthropic (đọc ngày 2026-12-12):

- Claude Desktop (tab Code, phiên Local, chế độ quyền, PATH trên Windows, "Session not finding installed tools"): https://code.claude.com/docs/en/desktop
- Bắt đầu với app Desktop (tải, đăng nhập, chọn Local và thư mục, gói cần có): https://code.claude.com/docs/en/desktop-quickstart
- Skill (vị trí thư mục, `/skills`, `/reload-skills`, phiên Cowork/cloud không đọc skill trên máy): https://code.claude.com/docs/en/skills
- Cài đặt, yêu cầu hệ thống, gói tài khoản, Git for Windows: https://code.claude.com/docs/en/setup
- Xử lý lỗi cài đặt: https://code.claude.com/docs/en/troubleshoot-install.md
- Skill trong phần chat claude.ai: https://support.claude.com/en/articles/12512180-using-skills-in-claude
- Giới hạn máy ảo của phần chat (mạng, 30 MB): https://support.claude.com/en/articles/12111783-create-and-edit-files-with-claude
