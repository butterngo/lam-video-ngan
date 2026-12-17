# lam-video-ngan

Repo này làm video dọc ngắn (TikTok 9:16, 1080x1920) bằng hyperframes và Remotion, chạy trong Claude Code.
Khi người dùng nói "làm video về ...", dùng lệnh `/lam-video <chủ đề>` hoặc skill ở `SKILL.md`.

- Trả lời người dùng bằng tiếng Việt, ngắn gọn, không dùng thuật ngữ lập trình nếu không cần.
- Không lướt, cào hay đăng nhập TikTok / Facebook / YouTube. Không đăng bài thay người dùng.
- Không bao giờ đọc hay ghi file `.env`, khoá API, mật khẩu; khoá chỉ lấy từ biến môi trường.
- Không thêm nhạc vào video (bản quyền). Không dùng mặt người thật hay logo thương hiệu trong cảnh.
- Cài gói và tải về (`npm run setup`, `winget`, `brew`) chỉ chạy sau khi người dùng đồng ý.
- Dừng mọi tiến trình mình bật (render, Chrome) khi xong.
