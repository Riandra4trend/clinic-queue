import { ERROR_CODE, HEADER, type TRole } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import type { TAppContext } from "../app-context.ts";
import type { TStaffSession } from "../auth/auth-service.ts";
import { appError } from "../platform/errors.ts";
import { CONTEXT_KEY, SESSION_COOKIE, type THonoContext, type THonoEnv } from "../platform/http/hono-env.ts";

const BEARER = /^Bearer\s+(.+)$/i;
const CLINIC_PARAM = "clinicId";

const tokenOf = (c: THonoContext): string | null => {
	const bearer = BEARER.exec(c.req.header(HEADER.AUTHORIZATION) ?? "")?.[1];
	return bearer ?? getCookie(c, SESSION_COOKIE) ?? null;
};

export const requireStaff =
	(app: TAppContext): MiddlewareHandler<THonoEnv> =>
	async (c, next): Promise<void> => {
		const token = tokenOf(c);
		if (G.isNullable(token)) {
			throw appError(ERROR_CODE.UNAUTHENTICATED);
		}
		const session = app.auth.resolve(token);
		const clinicId = c.req.param(CLINIC_PARAM);
		if (G.isNotNullable(clinicId) && clinicId !== session.clinic.id) {
			throw appError(ERROR_CODE.FORBIDDEN);
		}
		c.set(CONTEXT_KEY.SESSION, session);
		c.set(
			CONTEXT_KEY.LOGGER,
			c.get(CONTEXT_KEY.LOGGER).child({ clinic_id: session.clinic.id, staff_id: session.staff.id }),
		);
		await next();
	};

export const requireRole =
	(roles: readonly TRole[]): MiddlewareHandler<THonoEnv> =>
	async (c, next): Promise<void> => {
		if (!A.includes(roles, c.get(CONTEXT_KEY.SESSION).staff.role)) {
			throw appError(ERROR_CODE.FORBIDDEN);
		}
		await next();
	};

export const sessionOf = (c: THonoContext): TStaffSession => c.get(CONTEXT_KEY.SESSION);
