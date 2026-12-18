# CONTEXT — hệ thống task Claude Code + widget (ghi 18/12/2026)

File này là bộ nhớ chung. Phiên Claude Code nào làm việc với repo này đọc file này trước.
Repo public: không ghi tiền, khách hàng, số điện thoại, token, mật khẩu, URL nội bộ.

## Mục tiêu của Long
- Một widget Màn hình chính iPhone hiện, theo từng dự án: task đã lên kế hoạch, task đã xong, mục tiêu ngắn hạn.
- CHỈ task của Claude Code. Tự động hoàn toàn, không nhập tay.
- GitHub là trung gian giữa widget và Claude Code.
- Mỗi dự án có nhiều task; làm xong việc nào Claude Code phải tự tick ngay.
- Muốn: chạm 1 lần vào task trên widget là Claude Code trên máy tính làm luôn task đó, xong tự tick và báo kết quả.
- Mục tiêu ngắn hạn và chỉnh task: Long tự đặt/sửa sau.

## Thành phần
| Phần | Ở đâu | Việc |
|---|---|---|
| `tasks.json` | repo này | nguồn sự thật duy nhất của task. Định dạng: README.md |
| Widget "Task Claude Code" | artifact iPhone trên claude.ai | đọc `raw.githubusercontent.com/.../main/tasks.json` mỗi ~30 phút + nút ↻ |
| `runner/` | repo này, chạy trên máy tính Long | nhận lệnh "làm task" từ widget, giao cho Claude Code |
| Quy tắc tick | mục "Đồng bộ task lên widget — BẮT BUỘC" trong CLAUDE.md từng dự án | Claude Code tự cập nhật tasks.json |

## Dự án và thư mục
| id | Tên | Thư mục trên máy | Ghi chú |
|---|---|---|---|
| `trang-bot` | trang-bot | `C:\Users\Admin\trang-bot` | chatbot trả lời trên **Page** (Meta API). ĐÃ XONG phần dựng; còn lại chỉ là theo phản hồi thật để nâng cách trả lời |
| `dang-bai` | Đăng bài | `C:\Users\Admin\fb-cdp` | đăng bài nhóm Facebook **và** bot trả lời tin nhắn trong fb-cdp. Mọi task ở fb-cdp ghi vào id này, KHÔNG ghi vào `trang-bot` |
| `website` | Website | `C:\Users\Admin\laptop-site` | laptopkontum.com + phòng web |
| `nhom-sua-chua` | Nhóm hỗ trợ sửa chữa | tạm chung `laptop-site` | Long muốn tách sang `C:\Users\Admin\nhom-sua-chua` (đã dặn trong CLAUDE.md của laptop-site). Chưa có task |

Chưa dự án nào có repo riêng cho Đăng bài/Website/Nhóm theo nghĩa "dự án mới"; chưa có `goal` (Long sẽ đặt).

## Task đã nạp (từ file dự án, 18/12)
- **dang-bai**: lấy từ mục "Còn dở" trong fb-cdp/CLAUDE.md (ghi từ tháng 9, có thể đã cũ — Long sẽ rà).
- **website**: lấy từ phòng web (viec.jsonl, báo cáo w33–w39). Ghi chú: robots.txt thật (đọc 18/12) chỉ có
  `User-agent: *` / `Allow: /` / Sitemap → lỗi "robots chặn toàn web" lặp ở w33–w39 nhiều khả năng là kiem-web.js báo nhầm
  (kiem-web.js:68 bắt mọi dòng `Disallow: /`). Cloudflare có thể trả khác cho Googlebot — chưa chắc chắn hẳn.

## Widget — hành vi hiện tại
- Cỡ nhỏ: tên dự án, số việc còn, x/y xong, thanh tiến độ, nút ">" đổi dự án.
- Cỡ vừa: tên + ">" + ↻, mục tiêu (hoặc "Chưa đặt mục tiêu"), số việc còn, thanh + x/y xong. Không có danh sách task.
- Cỡ lớn trở lên: + danh sách task (đang làm ◐, chưa làm ○, xong ✓), lật trang ‹ ›. Cỡ rất lớn có thêm bảng "Các dự án".
- Chạm 2 lần (trong 20 giây) vào task chưa làm → POST `https://tasks.laptopkontum.com/run` `{project, title}`.
  Hiện "Đã gửi cho máy tính". Runner chưa cài thì báo lỗi.
- Màu: xanh rêu đậm, thanh xanh bạc hà (Long chê đỏ).
- Long đã yêu cầu nhưng CHƯA làm được (vướng giới hạn kiểm tra widget): nút ‹ › to hơn có nền riêng + nút về dự án trước.
- Mở thẳng phiên Claude Code cũ với tin nhắn điền sẵn: app Claude KHÔNG hỗ trợ (link phiên cũ không nhận `q`;
  `claude.ai/code/new?q=` chỉ mở phiên mới). Vì vậy chọn hướng runner.

## Runner (`runner/server.js`) — CHƯA CÀI
- Long bấm đúp `C:\Users\Admin\trang-bot\cai-task-runner.cmd` → clone repo về `C:\Users\Admin\claude-tasks` →
  mở Claude Code làm theo `runner/SETUP.md` (thêm hostname `tasks.laptopkontum.com` vào named tunnel của trang-bot →
  `http://localhost:8787`, lấy cấu hình Telegram có sẵn ở fb-cdp làm biến môi trường, tự chạy khi bật máy, kiểm tra).
- Runner: chỉ chạy task có thật và chưa `done`; 1 task một lúc; tối đa 6 lần/giờ; tối đa 45 phút/lần;
  đánh `doing` + push → `claude -c -p` trong thư mục dự án (tiếp phiên gần nhất) → Claude Code tự `done` + push →
  Telegram báo bắt đầu và kết quả. Log: `runner/runner.log` (không commit).
- Rủi ro Long đã được nói: chạy không người duyệt từng bước; ai biết URL cũng gửi được (chỉ chạy task có sẵn, giới hạn số lần).

## Giới hạn của chat claude.ai (phiên viết file này)
- Chỉ đọc/ghi file trong thư mục đã cho quyền (fb-cdp, laptop-site, trang-bot); không chạy lệnh trên máy.
- Không nhắn trực tiếp được vào phiên Claude Code trên máy; điều khiển màn hình không thao tác được app Claude,
  terminal chỉ được bấm chuột.
- Mạng của chat chặn `tasks.laptopkontum.com` (Long có thể cho phép ở claude.ai > Settings > Capabilities).
- Kênh giao tiếp gián tiếp: thêm task vào `tasks.json` (phiên dự án đọc khi bắt đầu) hoặc qua runner.

## Việc còn mở
1. Long chạy `cai-task-runner.cmd`, duyệt các bước trong cửa sổ đó.
2. Kiểm tra runner: chạm 2 lần một task trên widget → Telegram "▶️ Bắt đầu".
3. Long đặt `goal` cho từng dự án và rà task Đăng bài/Website.
4. Làm lại nút ‹ › to hơn + nút dự án trước trên widget.
5. Tách Nhóm hỗ trợ sửa chữa sang thư mục riêng.
