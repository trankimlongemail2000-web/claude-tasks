# Cài task runner trên máy tính (dán nguyên đoạn dưới vào 1 phiên Claude Code trên máy)

```
Cài task runner của repo trankimlongemail2000-web/claude-tasks trên máy này:
1. Clone (hoặc pull) repo về C:\Users\Admin\claude-tasks.
2. Đọc runner/server.js và runner/folders.json. Sửa folders.json nếu đường dẫn dự án trên máy khác.
3. Thêm hostname tasks.laptopkontum.com vào named Cloudflare tunnel đang dùng cho trang-bot,
   trỏ vào http://localhost:8787 (thêm ingress + DNS route), khởi động lại tunnel.
4. Lấy TELEGRAM_BOT_TOKEN và TELEGRAM_CHAT_ID từ cấu hình Telegram đang có trong C:\Users\Admin\fb-cdp
   (telegram.json hoặc .env), đặt thành biến môi trường cho runner. KHÔNG ghi token vào repo claude-tasks.
5. Cho runner tự chạy khi bật máy (Task Scheduler hoặc cách trang-bot đang dùng), rồi chạy ngay.
6. Kiểm tra: POST https://tasks.laptopkontum.com/run với body {"project":"website","title":"không có"}
   phải trả 400 "task không có hoặc đã xong". Báo lại kết quả.
```

## Runner làm gì
- Nhận `POST /run` `{project, title}` từ widget. Chỉ chạy task có thật trong tasks.json và chưa `done`.
- Mỗi lần 1 task, tối đa 6 lần/giờ, mỗi lần tối đa 45 phút.
- Đánh dấu `doing` + push, chạy `claude -c -p` (tiếp phiên gần nhất) trong thư mục dự án,
  Claude Code tự sửa file và push, rồi tự đánh `done` khi xong.
- Gửi Telegram khi bắt đầu và khi xong (kèm tóm tắt kết quả).
- Ghi log ở runner/runner.log (đừng commit file này).
