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

## Dự án, thư mục và phiên (chốt 18/12)
Mỗi dự án = 1 id (không đổi) = 1 thư mục = 1 phiên Claude Code. CLAUDE.md của cả 4 thư mục đã có mục "Đồng bộ task lên widget" (18/12). Tên phiên = tên dự án trên widget.
| id | Tên (widget + phiên) | Thư mục trên máy | Ghi chú |
|---|---|---|---|
| `trang-bot` | Chatbot Fanpage | `C:\Users\Admin\trang-bot` | chatbot trả lời trên **Page** (Meta API). ĐÃ XONG phần dựng; còn lại chỉ là theo phản hồi thật để nâng cách trả lời |
| `dang-bai` | Đăng bài & Chatbot | `C:\Users\Admin\fb-cdp` | đăng bài nhóm Facebook **và** chatbot trả lời tin nhắn nick cá nhân. Mọi task ở fb-cdp ghi vào id này, KHÔNG ghi vào `trang-bot` |
| `website` | Website Laptopkontum.com | `C:\Users\Admin\laptop-site` | laptopkontum.com + phòng web. KHÔNG còn chứa việc của nhóm |
| `nhom-sua-chua` | Nhóm sửa chữa | `C:\Users\Admin\fb-page` | quản lý nhóm FB "Hỗ Trợ Sửa Lỗi Máy Tính Kon Tum": kết bạn, tìm khách, đăng bài nhóm. Bỏ ý định tách sang thư mục `nhom-sua-chua` |

Đổi tên chỉ đổi tên hiển thị (`name`, tên phiên). id giữ nguyên vì CLAUDE.md các dự án, `runner/folders.json` và widget đều dùng id.
18/12 chiều: phiên "Website" (terminal) và "Đăng bài & Chatbot" cũ (Remote Control) được thay bằng 2 phiên Claude Desktop mới cùng thư mục, phiên cũ bàn giao rồi dừng.
Ô `chat` trong tasks.json = link phiên trên claude.ai/code; đổi phiên thì cập nhật link.
Phiên claude-tasks ("Tiện ích Task Iphone") lo repo này, widget và runner; điều phối 4 phiên dự án.

Chưa dự án nào có repo riêng cho Đăng bài/Website/Nhóm theo nghĩa "dự án mới"; chưa có `goal` (Long sẽ đặt).

## Task đã nạp (từ file dự án, 18/12)
- **dang-bai**: lấy từ mục "Còn dở" trong fb-cdp/CLAUDE.md (ghi từ tháng 9, có thể đã cũ — Long sẽ rà).
- **website**: lấy từ phòng web (viec.jsonl, báo cáo w33–w39). Ghi chú: robots.txt thật (đọc 18/12) chỉ có
  `User-agent: *` / `Allow: /` / Sitemap → lỗi "robots chặn toàn web" lặp ở w33–w39 nhiều khả năng là kiem-web.js báo nhầm
  (kiem-web.js:68 bắt mọi dòng `Disallow: /`). Cloudflare có thể trả khác cho Googlebot — chưa chắc chắn hẳn.

## Widget — hành vi hiện tại
- Cỡ nhỏ: tên dự án, số việc còn, x/y xong, hàng nút ‹ › đổi dự án (to, có nền).
- Cỡ vừa: tên + ‹ › + ↻, mục tiêu (hoặc "Chưa đặt mục tiêu"), số việc còn, thanh + x/y xong. Không có danh sách task.
- Cỡ lớn trở lên: + danh sách task (đang làm ◐, chưa làm ○, xong ✓), nút ‹ › đổi dự án (44x36, có nền) cạnh tên; mũi tên lật trang nhỏ trên dòng tiêu đề danh sách do app tự vẽ, không chỉnh cỡ được. Cỡ rất lớn có thêm bảng "Các dự án".
- Chạm vào task chưa xong → mở thẳng app Claude ở phiên của dự án (link ô `chat`). Widget KHÔNG gọi mạng khi bấm:
  bản có action fetch/POST (chạm 2 lần gửi lệnh tới runner, bản 6 và 9) treo mãi trên iPhone và kẹt mọi nút.
  Runner + trang xác nhận GET /run vẫn chạy, mở bằng Safari nếu cần. Bản dựng widget mới nhất: `.widget10/`.
  Bấm tên dự án → mở link phiên chat trong ô `chat` của tasks.json (nếu có).
  Lần chạm 1: tiêu đề danh sách đổi thành "Chạm lần nữa để chạy", task tô xanh. Sau lần 2: "Đã gửi cho máy tính". Runner chưa cài thì báo lỗi.
- Màu: xanh rêu đậm, thanh xanh bạc hà (Long chê đỏ).
- **Sau MỖI lần đăng bản widget mới: Long phải mở widget đó 1 lần trong app Claude trên iPhone** (Artifacts → bấm vào widget).
  Chưa mở thì widget trên Màn hình chính bấm nút nào cũng treo (hiện thanh xám chờ mãi). Lỗi này mất cả buổi 18/12 mới tìm ra:
  không phải do code, mạng hay runner. Widget mới tạo cũng phải mở 1 lần trong app thì mới hiện trong Edit Widget.
- Bản dựng widget nằm ở `.widget/` (gitignore). Sửa widget: đọc artifact "Task Claude Code" trên claude.ai rồi dùng skill iphone-widget-builder.
- Mở thẳng phiên Claude Code cũ với tin nhắn điền sẵn: app Claude KHÔNG hỗ trợ (link phiên cũ không nhận `q`;
  `claude.ai/code/new?q=` chỉ mở phiên mới). Vì vậy chọn hướng runner.

## Runner (`runner/server.js`) — ĐÃ CÀI, CHẠY (18/12)
- Tự chạy khi bật máy: Task Scheduler `claude-tasks-runner` → node server.js, nghe 127.0.0.1:8788.
- Cloudflare: tunnel `trang-bot` (quản lý trên dashboard, cloudflared chạy service bằng token) có route
  `tasks.laptopkontum.com` → `http://127.0.0.1:8788` (thêm 18/12; trước đó hostname rơi sang Vercel, lệnh đi lạc).
- Cloudflare 01/01/2027 (phiên dang-bai, Long đồng ý): tunnel `trang-bot` thêm route `khach.laptopkontum.com` → `http://127.0.0.1:8796`
  (app chăm khách của fb-cdp, có đăng nhập; kiểm sống: `/khoe`). Xoá 189 dòng DNS rác, còn 12 dòng. Sau đó thêm dòng riêng
  `kiemtra` (CNAME `cname.vercel-dns.com`, Proxied), nay 13 dòng; `kiemtra` không còn dựa vào 2 dòng `*`, 2 dòng đó vẫn giữ.
- App chăm khách (Long giao 01/01/2027): phiên `dang-bai` giữ code app và khách nick cá nhân, phiên `trang-bot` lo khách Fanpage và không sửa file trong fb-cdp.
  Có chăm khách thu cũ đổi mới; khách chỉ bán máy thì bỏ qua. Câu nhắc chỉ gửi khi Long bấm.
- GET /run = trang xác nhận, POST /run-form = chạy (từ trang), POST /run = JSON (giữ cho tương thích).
- Runner dùng bản clone RIÊNG `C:\Users\Admin\.claude-tasks-runner` (tự clone), không đụng thư mục claude-tasks dùng chung;
  commit với `-c user.name=Claude` vì máy chưa có git user. Log chỉ ghi khi chạy/lỗi, không ghi lệnh bị từ chối.
- Long bấm đúp `C:\Users\Admin\trang-bot\cai-task-runner.cmd` → clone repo về `C:\Users\Admin\claude-tasks` →
  mở Claude Code làm theo `runner/SETUP.md` (thêm hostname `tasks.laptopkontum.com` vào named tunnel của trang-bot →
  `http://localhost:8788`, lấy cấu hình Telegram có sẵn ở fb-cdp làm biến môi trường, tự chạy khi bật máy, kiểm tra).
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
1. Kiểm tra runner từ iPhone: chạm 1 task trên widget → trang xác nhận → Chạy → Telegram "▶️ Bắt đầu".
2. Long đặt `goal` cho từng dự án và rà task Đăng bài/Website.

## App Claude trên máy (đổi 22/12/2026)
- Chỉ còn MỘT app: bản cài kiểu Squirrel ở `%LOCALAPPDATA%\AnthropicClaude` (19.39161.x). Đã gỡ bản MSIX cũ 2.31226 vì hai app
  chạy song song, mỗi app một kho phiên riêng nên phiên bị trùng và hiện offline.
- Hồ sơ 11 phiên Code đã chép sang `%APPDATA%\Claude\claude-code-sessions`, giữ nguyên mã phiên (link `chat` trong tasks.json không đổi).
- Link `claude://` (HKCU\Software\Classes\claude) trỏ về app mới.
- Kiểm tra phiên bản app: xem thư mục `app-*` ở trên, KHÔNG dùng `Get-AppxPackage` (22/12 báo nhầm "không cập nhật được" vì vậy).
- Sao lưu app cũ: `C:\Users\Admin\dieu-phoi\sao-luu-app-claude-cu`.

## Trực 24/7 (từ 23/12/2026)
- Bộ trực `C:\Users\Admin\dieu-phoi\truc\giam-sat.js` (Task Scheduler "dieu-phoi truc 24-7", chạy ẩn, mỗi 10 phút tự bật nếu chưa chạy):
  đo mỗi phút, bật lại chương trình đã chết, không tắt gì, ghi sự kiện để đánh thức phiên quản trị. Trang xem: cổng 8799 trên máy.
- Phiên quản trị giao ban 08:30, 13:30, 21:00 theo `dieu-phoi\truc\QUY-TRINH.md`; các phiên báo việc bằng `bao-viec.js` cùng thư mục.
