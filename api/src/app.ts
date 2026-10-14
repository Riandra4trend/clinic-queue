import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import type { TAppContext } from "./app-context.ts";
import { ROUTE } from "./http/route-patterns.ts";
import { authRoutes } from "./http/routes/auth-routes.ts";
import { healthRoutes } from "./http/routes/health-routes.ts";
import { publicRoutes } from "./http/routes/public-routes.ts";
import { staffAdminRoutes } from "./http/routes/staff-admin-routes.ts";
import { staffDeskRoutes } from "./http/routes/staff-desk-routes.ts";
import { staffQueueRoutes } from "./http/routes/staff-queue-routes.ts";
import { statusRoutes } from "./http/routes/status-routes.ts";
import { requireStaff } from "./http/staff-guard.ts";
import { mountStaticWeb } from "./http/static-web.ts";
import { createErrorHandler, handleNotFound } from "./platform/http/error-handler.ts";
import type { THonoEnv } from "./platform/http/hono-env.ts";
import { requestContext } from "./platform/http/request-context.ts";

const ROOT = "/";
const EVERY_PATH = "*";

export const createApp = (context: TAppContext): Hono<THonoEnv> => {
	const app = new Hono<THonoEnv>();
	app.use(EVERY_PATH, requestContext(context.logger));
	app.use(EVERY_PATH, secureHeaders());
	app.onError(createErrorHandler(context.logger));
	app.route(ROOT, healthRoutes(context));
	app.route(ROOT, authRoutes(context));
	app.route(ROOT, publicRoutes(context));
	app.route(ROOT, statusRoutes(context));
	app.use(ROUTE.CLINIC_ALL, requireStaff(context));
	app.route(ROOT, staffQueueRoutes(context));
	app.route(ROOT, staffDeskRoutes(context));
	app.route(ROOT, staffAdminRoutes(context));
	mountStaticWeb(app, context.config.webDistDir);
	app.notFound(handleNotFound);
	return app;
};
