---
description: Làm một video dọc ngắn (TikTok 9:16) từ một chủ đề, bằng hyperframes hoặc Remotion
argument-hint: <chủ đề, ví dụ "5 mẹo tiết kiệm tiền">
---

Làm một video dọc ngắn về: $ARGUMENTS

Làm theo skill `lam-video-ngan` (file `SKILL.md` ở thư mục gốc repo). Tóm tắt:

1. Chạy `node scripts/check-env.mjs`. Thiếu gì thì giải thích bằng tiếng Việt dễ hiểu, đưa đúng lệnh cài
   cho hệ điều hành này và chỉ chạy sau khi tôi đồng ý. Thiếu `node_modules` thì hỏi rồi chạy `npm run setup`.
2. Nếu chủ đề còn mơ hồ, hỏi tôi đúng MỘT câu: người xem là ai, họ gặp vấn đề gì.
3. Viết kịch bản 3-6 dòng tiếng Việt, tối đa 45 giây. Câu đầu nêu vấn đề hoặc lợi ích.
4. Chạy `npm run templates`, chọn cảnh cho từng dòng, viết file `my-videos/<tên>.plan.json`
   (xem `samples/*.plan.json`). Mặc định không giọng đọc. Giọng đọc miễn phí vi-VN-NamMinhNeural chỉ khi tôi muốn.
5. Dựng: `node scripts/hf-make.mjs my-videos/<tên>.plan.json out/<tên>.mp4`. Xem vài khung hình, sửa chữ nào dài quá.
6. Viết caption đăng TikTok (dòng đầu nêu vấn đề, có lời kêu gọi lưu video). Nhắc tôi tự thêm nhạc trên TikTok
   hoặc dùng nhạc tôi có bản quyền.

Không lướt, không cào TikTok / Facebook / YouTube. Không đăng bài thay tôi. Không thêm nhạc vào file.
