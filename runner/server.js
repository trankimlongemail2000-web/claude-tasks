// Task runner: nhận lệnh từ widget "Task Claude Code" và giao cho Claude Code làm.
// Chạy trên máy tính của Long:  node runner/server.js
// Không phụ thuộc gói ngoài. Cấu hình bí mật (Telegram) đọc từ biến môi trường, KHÔNG ghi vào repo.
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID  (tuỳ chọn: không có thì chỉ ghi log)
//   TASKS_REPO   đường dẫn bản clone của claude-tasks (mặc định: thư mục cha của runner)
//   PORT         mặc định 8787 (Cloudflare tunnel trỏ hostname vào http://localhost:PORT)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn, execFileSync } = require("child_process");

const REPO = process.env.TASKS_REPO || path.resolve(__dirname, "..");
const PORT = +process.env.PORT || 8787;
const FOLDERS = JSON.parse(fs.readFileSync(path.join(__dirname, "folders.json"), "utf8"));
const MAX_PER_HOUR = 6;
const LOG = path.join(__dirname, "runner.log");

let running = null;           // { project, title, started }
const history = [];           // thời điểm các lần chạy trong 1 giờ qua

const log = (...a) => { const line = new Date().toISOString() + " " + a.join(" "); console.log(line); fs.appendFileSync(LOG, line + "\n"); };
const git = (...args) => execFileSync("git", ["-C", REPO, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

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
    `Cuối cùng trả lời 3-6 dòng: đã làm gì, kết quả, việc Long cần làm (nếu có).`,
  ].join("\n");
  running = { project, title, started: Date.now() };
  history.push(Date.now());
  log("chạy:", project, "|", title);
  telegram(`▶️ Bắt đầu: ${title} (${project})`);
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
    telegram(`${state === "done" ? "✅ Xong" : "⚠️ Chưa xong"}: ${title} (${project})\n\n${out.trim().slice(-3000) || "(không có kết quả)"}`);
    running = null;
  });
}

http.createServer((req, res) => {
  const reply = (code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
  if (req.method !== "POST" || req.url !== "/run") return reply(404, { ok: false });
  let body = "";
  req.on("data", d => { body += d; if (body.length > 2000) req.destroy(); });
  req.on("end", () => {
    try {
      const { project, title } = JSON.parse(body || "{}");
      if (typeof project !== "string" || typeof title !== "string" || !FOLDERS[project]) return reply(400, { ok: false, why: "dự án không hợp lệ" });
      while (history.length && Date.now() - history[0] > 3600e3) history.shift();
      if (running) return reply(409, { ok: false, why: "đang chạy task khác" });
      if (history.length >= MAX_PER_HOUR) return reply(429, { ok: false, why: "quá số lần chạy trong 1 giờ" });
      const t = (readTasks().projects.find(p => p.id === project)?.tasks || []).find(x => x.title === title);
      if (!t || t.status === "done") return reply(400, { ok: false, why: "task không có hoặc đã xong" });
      setStatus(project, title, "doing");
      runTask(project, title);
      reply(202, { ok: true });
    } catch (e) { log("lỗi:", e.message); reply(500, { ok: false }); }
  });
}).listen(PORT, "127.0.0.1", () => log("task runner nghe ở http://127.0.0.1:" + PORT));
