import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const frontend = join(root, "frontend");
const python = process.env.SPAMGUARD_PYTHON || join(root, ".venv", "Scripts", "python.exe");
const host = "127.0.0.1";
const apiPort = 8000;
const webPort = 3002;
const webUrl = "http://" + host + ":" + webPort;
const runtimeDir = join(root, ".spamguard-local");
const logPath = join(runtimeDir, "startup.log");
const children = [];
const noBrowser = process.argv.includes("--no-browser");
let stopping = false;
let logEnabled = false;

function writeLog(text, stream = process.stdout) {
  stream.write(text);
  if (logEnabled) appendFileSync(logPath, text);
}

function stopServices() {
  if (stopping) return;
  stopping = true;
  for (const child of [...children].reverse()) {
    if (!child.pid || child.exitCode !== null || child.signalCode !== null) continue;
    // The Windows venv launcher may have a child Python interpreter.
    spawnSync("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
      windowsHide: true,
    });
  }
}

function abort(message) {
  process.exitCode = 1;
  try {
    writeLog(message + "\n", process.stderr);
  } finally {
    stopServices();
  }
}

process.once("SIGINT", stopServices);
process.once("SIGTERM", stopServices);

function checkPort(port) {
  return new Promise((resolve, reject) => {
    const listener = createServer();
    listener.once("error", reject);
    listener.listen(port, host, () => listener.close(resolve));
  });
}

function launch(label, executable, args, cwd, env) {
  const child = spawn(executable, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  children.push(child);
  child.stdout.on("data", (data) => writeLog(data));
  child.stderr.on("data", (data) => writeLog(data, process.stderr));
  child.once("error", (error) => {
    if (!stopping) abort(label + " gagal dijalankan. " + error.message);
  });
  child.once("exit", (code, signal) => {
    if (!stopping) abort(label + " berhenti (status " + (code ?? signal) + ").");
  });
}

async function isReady(timeoutMs) {
  try {
    const res = await fetch(webUrl + "/api/health", { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return false;
    const status = await res.json();
    return status.status === "ready" && status.model_name === "Linear SVM";
  } catch {
    return false;
  }
}

async function waitUntilReady() {
  const deadline = Date.now() + 180_000;
  while (!stopping && Date.now() < deadline) {
    if (await isReady(3500)) return true;
    await delay(1000);
  }
  return false;
}

function openBrowser() {
  if (noBrowser) return;
  // The URL is fixed to the local server above.
  const child = spawn("cmd.exe", ["/d", "/c", 'start "" ' + webUrl + "/"], {
    stdio: "ignore",
    windowsHide: true,
    windowsVerbatimArguments: true,
  });
  const manual = () => console.error("Buka " + webUrl + " secara manual.");
  child.once("error", manual);
  child.once("exit", (code) => { if (code !== 0) manual(); });
}

async function main() {
  if (await isReady(2500)) {
    console.log("SpamGuard sudah siap di " + webUrl);
    openBrowser();
    return;
  }

  mkdirSync(runtimeDir, { recursive: true });
  logEnabled = true;
  writeLog("\n" + new Date().toISOString() + "  Menyalakan SpamGuard. Tunggu sampai model siap.\n");

  if (!existsSync(python)) throw new Error("Python .venv belum tersedia. Ikuti setup backend di README.md.");
  if (!existsSync(join(frontend, "node_modules", "next", "dist", "bin", "next"))) {
    throw new Error("Dependensi frontend belum tersedia. Jalankan npm ci dari folder frontend.");
  }
  const [build] = [".next-production", ".next-release"]
    .map((directory) => ({ directory, modified: statSync(join(frontend, directory, "BUILD_ID"), { throwIfNoEntry: false })?.mtimeMs }))
    .filter((entry) => entry.modified !== undefined)
    .sort((a, b) => b.modified - a.modified);
  if (!build) {
    throw new Error("Build produksi belum tersedia. Jalankan npm run build dari folder frontend.");
  }
  try {
    await Promise.all([checkPort(apiPort), checkPort(webPort)]);
  } catch (error) {
    if (error.code === "EADDRINUSE") {
      throw new Error("Port " + error.port + " sedang dipakai. Jika baru membuka launcher lain, tunggu sampai model siap.");
    }
    throw error;
  }

  launch("API", python, ["-B", "-m", "uvicorn", "backend.main:app", "--host", host, "--port", String(apiPort), "--no-access-log"],
    root, { ...process.env, OPENBLAS_NUM_THREADS: "1" });
  launch("Frontend", process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", host, "--port", String(webPort)],
    frontend,     { ...process.env, SPAMGUARD_BACKEND_URL: "http://" + host + ":" + apiPort, SPAMGUARD_NEXT_DIST_DIR: build.directory });

  if (!(await waitUntilReady())) {
    if (!stopping) abort("SpamGuard belum siap. Periksa .spamguard-local/startup.log untuk detail.");
    return;
  }
  writeLog("\nSpamGuard siap di " + webUrl + "\n");
  writeLog("Biarkan jendela ini terbuka. Tekan Ctrl+C untuk berhenti.\n\n");
  openBrowser();
}

main().catch((error) => abort(error.message));
