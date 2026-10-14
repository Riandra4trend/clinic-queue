import type { Context } from "hono";
import type { TStaffSession } from "../../auth/auth-service.ts";
import type { TLogger } from "../logger.ts";

export const CONTEXT_KEY = {
	REQUEST_ID: "requestId",
	LOGGER: "logger",
	SESSION: "session",
} as const;

export type THonoEnv = {
	Variables: {
		[CONTEXT_KEY.REQUEST_ID]: string;
		[CONTEXT_KEY.LOGGER]: TLogger;
		[CONTEXT_KEY.SESSION]: TStaffSession;
	};
};

export type THonoContext = Context<THonoEnv>;

export const SESSION_COOKIE = "cq_session";
