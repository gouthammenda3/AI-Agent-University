import { spawn, type ChildProcess } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import http from "node:http";
import { logger } from "./logger";

const privateDir = mkdtempSync(path.join(tmpdir(), "aau-"));
chmodSync(privateDir, 0o700);
export const pythonSocket = path.join(privateDir, "api.sock");
let child: ChildProcess | undefined;

function health(): Promise<boolean> {
  return new Promise((resolve) => {
    const request = http.get({ socketPath: pythonSocket, path: "/api/healthz", timeout: 500 },
      (res) => { res.resume(); resolve(res.statusCode === 200); });
    request.on("timeout", () => request.destroy());
    request.on("error", () => resolve(false));
  });
}

export async function startPythonBackend() {
  const root = path.resolve(import.meta.dirname, "../../..");
  child = spawn("uv", [
    "run", "--no-sync", "--project", root, "python", "-m", "uvicorn",
    "python.main:app", "--app-dir", path.join(root, "artifacts/api-server"),
    "--uds", pythonSocket, "--no-access-log",
  ], { cwd: root, stdio: ["ignore", "inherit", "inherit"], env: process.env });
  child.on("error", (err) => { logger.error({ err }, "Python backend could not start"); process.exit(1); });
  child.on("exit", (code) => { if (code !== null) { logger.error({ code }, "Python backend stopped"); process.exit(code || 1); } });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await health()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Python backend did not become healthy");
}

function cleanup() {
  child?.kill("SIGTERM");
  rmSync(privateDir, { recursive: true, force: true });
}
process.on("exit", cleanup);
process.on("SIGTERM", () => { cleanup(); process.exit(0); });
process.on("SIGINT", () => { cleanup(); process.exit(0); });
