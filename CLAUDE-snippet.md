## Đồng bộ task lên widget (claude-tasks) — BẮT BUỘC

Dự án này có mục trong `tasks.json` của repo `trankimlongemail2000-web/claude-tasks` (public).
id của dự án này: `<ĐẶT-ID-Ở-ĐÂY>`. Định dạng xem README.md của repo đó.

Quy tắc (làm như một phần của công việc, không cần hỏi lại):
1. Đầu phiên: clone hoặc `git pull` repo `claude-tasks`, đọc mục của dự án này để biết việc đang dở.
2. Khi lên kế hoạch: mỗi việc là 1 task riêng (`todo`). Một dự án có nhiều task, đừng gộp.
3. Khi bắt đầu 1 task: đổi sang `doing`.
4. NGAY KHI XONG 1 task (không đợi cuối phiên): đổi sang `done`, ghi `doneAt` (YYYY-MM-DD),
   cập nhật `updated`, commit "tasks: <id> xong <tên task>", push lên main.
   Nếu push bị từ chối: `git pull --rebase` rồi push lại.
5. Trước khi kết thúc phiên: kiểm tra lại mọi task đã làm xong trong phiên đều đã là `done`.
6. Khi mục tiêu ngắn hạn đổi: sửa `goal` (tối đa ~50 ký tự) và `due`.
7. Chỉ sửa mục của dự án này. Giữ JSON hợp lệ. Giữ tối đa 8 task `done` gần nhất.
8. Repo public: không ghi tiền, tên/số điện thoại khách hàng, token, mật khẩu, URL nội bộ vào task.
