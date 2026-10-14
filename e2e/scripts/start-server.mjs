import { execFileSync, execSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
const state = path.join(root, "e2e", ".state");
const port = process.env.E2E_PORT ?? "8788";
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
const env = {
	...process.env,
	APP_ENV: "test",
	LOG_LEVEL: "warn",
	DATABASE_PATH: path.join(state, "e2e.db"),
	CLOCK_START: process.env.E2E_CLOCK_START ?? `${today}T10:24:00+07:00`,
	APP_SECRET: randomBytes(32).toString("hex"),
	DEMO_MODE: "true",
	PORT: port,
	HOST: "127.0.0.1",
	PUBLIC_BASE_URL: `http://127.0.0.1:${port}`,
	WEB_DIST_DIR: path.join(root, "web", "dist"),
};

const run = (command) => execSync(command, { cwd: root, env, stdio: "inherit" });

rmSync(state, { recursive: true, force: true });
mkdirSync(state, { recursive: true });
run("npm run build -w @clinic-queue/web");
run("npm run build -w @clinic-queue/api");
execFileSync(
	process.execPath,
	[
		path.join(root, "node_modules", "tsx", "dist", "cli.mjs"),
		path.join(root, "api", "src", "scripts", "reset.ts"),
	],
	{
		cwd: root,
		env,
		stdio: "inherit",
	},
);

const server = spawn(process.execPath, [path.join(root, "api", "dist", "server.mjs")], {
	cwd: root,
	env,
	stdio: "inherit",
});
const stop = () => server.kill();
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
server.on("exit", (code) => process.exit(code ?? 0));
