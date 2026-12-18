# claude-tasks

Một file `tasks.json` do Claude Code cập nhật. Widget trên iPhone đọc file này qua
`https://raw.githubusercontent.com/trankimlongemail2000-web/claude-tasks/main/tasks.json`.

**Đọc `CONTEXT.md` trước** — bối cảnh đầy đủ: mục tiêu, dự án ↔ thư mục, widget, runner, việc còn mở.

**Repo này public: không ghi tiền, khách hàng, số điện thoại, token, mật khẩu hay địa chỉ nội bộ vào task.**

## Định dạng

```json
{
  "updated": "2026-12-18T03:10:00Z",
  "projects": [
    {
      "id": "trang-bot",
      "name": "trang-bot",
      "goal": "Mục tiêu ngắn hạn, 1 câu ngắn",
      "due": "2026-12-31",
      "tasks": [
        { "title": "Việc cần làm", "status": "todo" },
        { "title": "Việc đang làm", "status": "doing" },
        { "title": "Việc đã xong", "status": "done", "doneAt": "2026-12-18" }
      ]
    }
  ]
}
```

- `chat` (tuỳ chọn): link phiên Claude Code của dự án trên điện thoại, dạng `https://claude.ai/code/...`.
  Có ô này thì bấm tên dự án trên widget sẽ mở thẳng phiên đó. Link phải bắt đầu bằng `https://claude.ai/`.
- `status`: `todo` (đã lên kế hoạch), `doing` (đang làm), `done` (đã xong).
- `title` tối đa khoảng 45 ký tự. `goal` tối đa khoảng 60 ký tự. `due` có thể bỏ trống.
- Giữ tối đa 8 task `done` gần nhất mỗi dự án, xoá cái cũ hơn.
- Mỗi lần sửa thì cập nhật `updated` (giờ UTC).

## Đoạn dán vào CLAUDE.md của mỗi dự án

Xem `CLAUDE-snippet.md`.
