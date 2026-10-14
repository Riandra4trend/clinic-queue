import { randomBytes } from "node:crypto";
import { HEADER } from "@clinic-queue/contracts";
import type { MiddlewareHandler } from "hono";
import { LOG_EVENT } from "../../shared/log-events.ts";
import type { TLogger } from "../logger.ts";
import { CONTEXT_KEY, type THonoEnv } from "./hono-env.ts";

const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const REQUEST_ID_BYTES = 12;

export const resolveRequestId = (incoming: string | undefined): string =>
	incoming !== undefined && REQUEST_ID_PATTERN.test(incoming)
		? incoming
		: `req_${randomBytes(REQUEST_ID_BYTES).toString("base64url")}`;

export const requestContext =
	(logger: TLogger): MiddlewareHandler<THonoEnv> =>
	async (c, next): Promise<void> => {
		const started = performance.now();
		const requestId = resolveRequestId(c.req.header(HEADER.REQUEST_ID));
		const requestLogger = logger.child({ request_id: requestId });
		c.set(CONTEXT_KEY.REQUEST_ID, requestId);
		c.set(CONTEXT_KEY.LOGGER, requestLogger);
		c.header(HEADER.REQUEST_ID, requestId);
		await next();
		requestLogger.info(LOG_EVENT.HTTP_REQUEST, {
			method: c.req.method,
			path: c.req.path,
			status: c.res.status,
			duration_ms: Math.round(performance.now() - started),
		});
	};
