// Task runner: nhận lệnh từ widget "Task Claude Code" và giao cho Claude Code làm.
// Chạy trên máy tính của Long:  node runner/server.js
// Không phụ thuộc gói ngoài. Cấu hình bí mật (Telegram) đọc từ biến môi trường, KHÔNG ghi vào repo.
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID  (tuỳ chọn: không có thì chỉ ghi log)
//   TASKS_REPO   bản clone riêng của runner (mặc định: ~/.claude-tasks-runner, tự clone khi chưa có)
//   PORT         mặc định 8788 (8787 thuộc kho-server.js của fb-cdp) (Cloudflare tunnel trỏ hostname vào http://localhost:PORT)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn, execFileSync } = require("child_process");

// Bản clone RIÊNG của runner (không dùng thư mục claude-tasks mà các phiên đang sửa: pull --rebase sẽ hỏng khi có file sửa dở).
const REPO = process.env.TASKS_REPO || path.join(require("os").homedir(), ".claude-tasks-runner");
const ORIGIN = "https://github.com/trankimlongemail2000-web/claude-tasks.git";
if (!fs.existsSync(path.join(REPO, ".git"))) execFileSync("git", ["clone", "--quiet", ORIGIN, REPO], { stdio: "inherit" });
const PORT = +process.env.PORT || 8788; // 8787 là của kho-server fb-cdp, KHÔNG dùng
const FOLDERS = JSON.parse(fs.readFileSync(path.join(__dirname, "folders.json"), "utf8"));
const MAX_PER_HOUR = 6;
const LOG = path.join(__dirname, "runner.log");

let running = null;           // { project, title, started }
const history = [];           // thời điểm các lần chạy trong 1 giờ qua

const log = (...a) => { const line = new Date().toISOString() + " " + a.join(" "); console.log(line); fs.appendFileSync(LOG, line + "\n"); };
// Báo lỗi vào sổ sự kiện chung (C:\Users\Admin\su-kien-loi) để phiên quản trị xử lý.
const baoLoi = (moTa, chiTiet = "") => { try { execFileSync("node", [path.join(require("os").homedir(), "su-kien-loi", "bao-loi.js"), "runner", moTa, String(chiTiet).slice(0, 1500)]); } catch {} };
// Máy chưa đặt user.name/email cho git: khai ngay trong lệnh, không thì commit lỗi.
const git = (...args) => execFileSync("git", ["-C", REPO, "-c", "user.name=Claude", "-c", "user.email=noreply@anthropic.com", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

function readTasks() { git("pull", "--rebase", "--quiet"); return JSON.parse(fs.readFileSync(path.join(REPO, "tasks.json"), "utf8")); }
function setStatus(projectId, title, status) {
  const data = readTasks();
  const t = (data.projects.find(p => p.id === projectId)?.tasks || []).find(x => x.title === title);
  if (!t) return false;
  t.status = status; if (status === "done") t.doneAt = new Date().toISOString().slice(0, 10);
  data.updated = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  fs.writeFileSync(path.join(REPO, "tasks.json"), JSON.stringify(data, null, 2) + "\n");
  git("add", "tasks.json"); git("commit", "-m", `tasks: ${projectId} ${status} ${title}`, "--quiet");
  try { git("push", "--quiet"); } catch { git("pull", "--rebase", "--quiet"); git("push", "--quiet"); }
  return true;
}

async function telegram(text) {
  const { TELEGRAM_BOT_TOKEN: tok, TELEGRAM_CHAT_ID: chat } = process.env;
  if (!tok || !chat) return log("telegram: chưa cấu hình, bỏ qua");
  try {
    await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: text.slice(0, 3900) }) });
  } catch (e) { log("telegram lỗi:", e.message); }
}

function runTask(project, title) {
  const cwd = FOLDERS[project];
  const prompt = [
    `Làm task "${title}" của dự án ${project} (theo mục "Đồng bộ task lên widget" trong CLAUDE.md).`,
    `Task đã được đánh dấu doing. Làm xong thật sự thì đổi sang done (kèm doneAt) trong claude-tasks và push.`,
    `Nếu không làm được hoặc cần Long quyết định: giữ nguyên doing, không đoán.`,
    `Cuối cùng trả lời tối đa 3 dòng ngắn như nhân viên báo sếp: kết quả, việc Long cần làm (nếu có). Không ghi tên file, mã lỗi, nhật ký.`,
  ].join("\n");
  running = { project, title, started: Date.now() };
  history.push(Date.now());
  log("chạy:", project, "|", title);
  telegram(`▶️ Đang làm: ${title}`);
  const child = spawn("claude", ["-c", "-p", prompt, "--permission-mode", "acceptEdits",
    "--allowedTools", "Read,Edit,Write,Glob,Grep,Bash(git:*),Bash(node:*),Bash(npm:*)"],
    { cwd, shell: process.platform === "win32", windowsHide: true });
  let out = "";
  child.stdout.on("data", d => (out += d));
  child.stderr.on("data", d => (out += d));
  const timer = setTimeout(() => child.kill(), 45 * 60 * 1000);
  child.on("close", code => {
    clearTimeout(timer);
    let state = "?";
    try { const t = (readTasks().projects.find(p => p.id === project)?.tasks || []).find(x => x.title === title); state = t?.status || "?"; } catch {}
    log("xong:", project, "|", title, "| exit", code, "| status", state);
    if (code !== 0) baoLoi("task chạy lỗi: " + title + " (" + project + ")", "exit " + code + ": " + out.trim().slice(-800));
    telegram(`${state === "done" ? "✅ Xong" : "⚠️ Chưa xong"}: ${title}\n${out.trim().slice(-600) || "Không có kết quả, cần xem lại."}`);
    running = null;
  });
}

// Kiểm tra rồi giao task. Trả { code, ok, why }.
function findTask(project, title) {
  if (typeof project !== "string" || typeof title !== "string" || !FOLDERS[project]) return { code: 400, why: "dự án không hợp lệ" };
  const t = (readTasks().projects.find(p => p.id === project)?.tasks || []).find(x => x.title === title);
  if (!t || t.status === "done") return { code: 400, why: "task không có hoặc đã xong" };
  return { code: 200, ok: true };
}
function start(project, title) {
  const found = findTask(project, title);
  if (!found.ok) return found;
  while (history.length && Date.now() - history[0] > 3600e3) history.shift();
  if (running) return { code: 409, why: "đang chạy task khác: " + running.title };
  if (history.length >= MAX_PER_HOUR) return { code: 429, why: "quá số lần chạy trong 1 giờ" };
  setStatus(project, title, "doing");
  runTask(project, title);
  return { code: 202, ok: true };
}

// Trang nhỏ cho điện thoại: widget chỉ mở link (không tự gửi lệnh, vì lệnh gửi từ widget bị treo trên iPhone).
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const page = (title, body) => `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>body{margin:0;font:17px/1.45 -apple-system,system-ui,sans-serif;background:#1F4A42;color:#fff;padding:28px 20px}
h1{font-size:22px;margin:0 0 6px}p{margin:0 0 18px;color:#ffffffc7}.t{font-size:19px;font-weight:600;color:#fff;margin:14px 0 24px}
button{width:100%;height:56px;border:0;border-radius:14px;background:#9FE3C6;color:#10302A;font:600 19px -apple-system,system-ui,sans-serif}</style></head>
<body>${body}</body></html>`;

http.createServer((req, res) => {
  const reply = (code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
  const html = (code, title, body) => { res.writeHead(code, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); res.end(page(title, body)); };
  const url = new URL(req.url, "http://x");
  try {
    // Mở từ widget: hỏi lại trước khi chạy (link có thể bị mở nhầm hoặc bị xem trước).
    if (req.method === "GET" && url.pathname === "/run") {
      const project = url.searchParams.get("project"), title = url.searchParams.get("title");
      const found = findTask(project, title);
      if (!found.ok) return html(found.code, "Không chạy được", `<h1>Không chạy được</h1><p>${esc(found.why)}</p>`);
      return html(200, "Chạy task?", `<h1>Giao cho Claude Code?</h1><p>Dự án ${esc(project)}</p><div class="t">${esc(title)}</div>
<form method="post" action="/run-form"><input type="hidden" name="project" value="${esc(project)}"><input type="hidden" name="title" value="${esc(title)}">
<button type="submit">Chạy</button></form>`);
    }
  } catch (e) { log("lỗi:", e.message); baoLoi("runner lỗi khi mở trang xác nhận", e.message); return html(500, "Lỗi", "<h1>Lỗi trên máy tính</h1><p>Xem runner/runner.log</p>"); }
  if (req.method !== "POST" || (url.pathname !== "/run" && url.pathname !== "/run-form")) return reply(404, { ok: false });
  let body = "";
  req.on("data", d => { body += d; if (body.length > 2000) req.destroy(); });
  req.on("end", () => {
    const form = url.pathname === "/run-form";
    try {
      const a = form ? Object.fromEntries(new URLSearchParams(body)) : JSON.parse(body || "{}");
      const r = start(a.project, a.title);
      if (!form) return reply(r.code, r.ok ? { ok: true } : { ok: false, why: r.why });
      return r.ok ? html(202, "Đã gửi", `<h1>Đã giao cho Claude Code</h1><div class="t">${esc(a.title)}</div><p>Telegram sẽ báo khi bắt đầu và khi xong. Đóng trang này được rồi.</p>`)
        : html(r.code, "Không chạy được", `<h1>Không chạy được</h1><p>${esc(r.why)}</p>`);
    } catch (e) { log("lỗi:", e.message); baoLoi("runner lỗi khi nhận lệnh", e.message); form ? html(500, "Lỗi", "<h1>Lỗi trên máy tính</h1><p>Xem runner/runner.log</p>") : reply(500, { ok: false }); }
  });
}).listen(PORT, "127.0.0.1", () => log("task runner nghe ở http://127.0.0.1:" + PORT));
