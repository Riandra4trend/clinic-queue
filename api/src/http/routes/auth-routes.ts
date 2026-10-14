import {
	ACTOR_TYPE,
	API_PATH,
	AUDIT_ACTION,
	loginSchema,
	type TStaffSessionView,
} from "@clinic-queue/contracts";
import { Hono } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import type { TAppContext } from "../../app-context.ts";
import { AUDIT_TARGET } from "../../audit/audit-log.ts";
import { SESSION_HOURS } from "../../auth/auth-service.ts";
import { CONTEXT_KEY, SESSION_COOKIE, type THonoEnv } from "../../platform/http/hono-env.ts";
import { readJson } from "../../platform/http/validate.ts";
import { requireStaff, sessionOf } from "../staff-guard.ts";

const SECONDS_PER_HOUR = 3600;
const COOKIE_PATH = "/";
const SAME_SITE = "Strict";

export const authRoutes = (app: TAppContext): Hono<THonoEnv> => {
	const routes = new Hono<THonoEnv>();
	routes.post(API_PATH.LOGIN, async (c): Promise<Response> => {
		const input = await readJson(c, loginSchema);
		const result = app.auth.login(input, c.get(CONTEXT_KEY.REQUEST_ID));
		setCookie(c, SESSION_COOKIE, result.token, {
			httpOnly: true,
			secure: app.config.cookieSecure,
			sameSite: SAME_SITE,
			path: COOKIE_PATH,
			maxAge: SESSION_HOURS * SECONDS_PER_HOUR,
		});
		return c.json(result.view);
	});
	routes.get(API_PATH.ME, requireStaff(app), (c): Response => {
		const view: TStaffSessionView = app.auth.view(sessionOf(c));
		return c.json(view);
	});
	routes.post(API_PATH.LOGOUT, requireStaff(app), (c): Response => {
		const session = sessionOf(c);
		app.audit.record({
			clinicId: session.clinic.id,
			actor: { type: ACTOR_TYPE.STAFF, id: session.staff.id },
			action: AUDIT_ACTION.LOGOUT,
			targetType: AUDIT_TARGET.STAFF,
			targetId: session.staff.id,
			requestId: c.get(CONTEXT_KEY.REQUEST_ID),
			details: {},
		});
		deleteCookie(c, SESSION_COOKIE, { path: COOKIE_PATH });
		return c.body(null, 204);
	});
	return routes;
};
