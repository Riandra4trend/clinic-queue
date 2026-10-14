import { ERROR_CODE, HEADER, type TErrorCode, type TErrorEnvelope } from "@clinic-queue/contracts";
import type { ErrorHandler, NotFoundHandler } from "hono";
import { ERROR_MESSAGE } from "../../messages/errors/message.ts";
import { LOG_EVENT } from "../../shared/log-events.ts";
import { isAppError } from "../errors.ts";
import type { TLogger } from "../logger.ts";
import { CONTEXT_KEY, type THonoContext, type THonoEnv } from "./hono-env.ts";
import { resolveRequestId } from "./request-context.ts";

const SERVER_ERROR_FLOOR = 500;

export const errorEnvelope = (
	code: TErrorCode,
	message: string,
	details: unknown,
	requestId: string,
): TErrorEnvelope => ({ error: { code, message, details, request_id: requestId } });

const requestIdOf = (c: THonoContext): string =>
	c.get(CONTEXT_KEY.REQUEST_ID) ?? resolveRequestId(c.req.header(HEADER.REQUEST_ID));

export const createErrorHandler =
	(fallbackLogger: TLogger): ErrorHandler<THonoEnv> =>
	(error, c): Response => {
		const requestId = requestIdOf(c);
		const logger = c.get(CONTEXT_KEY.LOGGER) ?? fallbackLogger.child({ request_id: requestId });
		c.header(HEADER.REQUEST_ID, requestId);
		if (isAppError(error)) {
			const log = error.status >= SERVER_ERROR_FLOOR ? logger.error : logger.info;
			log(LOG_EVENT.EXPECTED_ERROR, { code: error.code, status: error.status });
			return c.json(errorEnvelope(error.code, error.message, error.details, requestId), error.status);
		}
		logger.error(LOG_EVENT.UNHANDLED_ERROR, { error });
		return c.json(
			errorEnvelope(ERROR_CODE.INTERNAL_ERROR, ERROR_MESSAGE[ERROR_CODE.INTERNAL_ERROR], null, requestId),
			500,
		);
	};

export const handleNotFound: NotFoundHandler<THonoEnv> = (c): Response =>
	c.json(errorEnvelope(ERROR_CODE.NOT_FOUND, ERROR_MESSAGE[ERROR_CODE.NOT_FOUND], null, requestIdOf(c)), 404);
