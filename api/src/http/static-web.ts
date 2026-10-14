import { existsSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { serveStatic } from "@hono/node-server/serve-static";
import type { Hono, MiddlewareHandler } from "hono";
import type { THonoEnv } from "../platform/http/hono-env.ts";

const INDEX = "index.html";
const ALL = "*";
const API_PREFIX = "/api/";
const POSIX_SEPARATOR = "/";
const WINDOWS_SEPARATOR = /\\/g;
const CURRENT_DIR = ".";

const toPosix = (path: string): string => path.replace(WINDOWS_SEPARATOR, POSIX_SEPARATOR);

const unlessApi =
	(handler: MiddlewareHandler<THonoEnv>): MiddlewareHandler<THonoEnv> =>
	async (c, next): Promise<Response | undefined> =>
		c.req.path.startsWith(API_PREFIX)
			? next().then((): undefined => undefined)
			: ((await handler(c, next)) ?? undefined);

export const mountStaticWeb = (app: Hono<THonoEnv>, webDistDir: string | null): boolean => {
	const absolute = webDistDir === null ? null : resolve(webDistDir);
	if (absolute === null || !existsSync(join(absolute, INDEX))) {
		return false;
	}
	const root = toPosix(relative(process.cwd(), absolute)) || CURRENT_DIR;
	app.get(ALL, unlessApi(serveStatic<THonoEnv>({ root })));
	app.get(ALL, unlessApi(serveStatic<THonoEnv>({ path: toPosix(join(root, INDEX)) })));
	return true;
};
