import {
	API_PATH,
	ERROR_CODE,
	HEALTH_STATUS,
	type TDemoAccount,
	type TDemoView,
	type THealthView,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { Hono } from "hono";
import type { TAppContext } from "../../app-context.ts";
import type { TClinic } from "../../catalog/clinic-repo.ts";
import type { TStaffRecord } from "../../catalog/staff-repo.ts";
import { appError } from "../../platform/errors.ts";
import type { THonoEnv } from "../../platform/http/hono-env.ts";
import { APP_VERSION, SERVICE_NAME } from "../../version.ts";

const API_HEALTH = "/api/health";

const demoAccounts = (app: TAppContext): readonly TDemoAccount[] =>
	A.flat(
		A.map(app.clinics.list(), (clinic: TClinic): readonly TDemoAccount[] =>
			A.map(
				app.staff.list(clinic.id),
				(staff: TStaffRecord): TDemoAccount => ({
					clinicSlug: clinic.slug,
					clinicName: clinic.name,
					username: staff.username,
					displayName: staff.displayName,
					role: staff.role,
				}),
			),
		),
	);

export const healthRoutes = (app: TAppContext): Hono<THonoEnv> => {
	const routes = new Hono<THonoEnv>();
	const health = (): THealthView => ({
		status: HEALTH_STATUS.OK,
		service: SERVICE_NAME,
		version: APP_VERSION,
		time: new Date(app.clock()).toISOString(),
	});
	routes.get(API_PATH.HEALTH, (c): Response => c.json(health()));
	routes.get(API_HEALTH, (c): Response => c.json(health()));
	routes.get(API_PATH.DEMO, (c): Response => {
		if (!app.config.demoMode) {
			throw appError(ERROR_CODE.DEMO_DISABLED);
		}
		const view: TDemoView = { enabled: true, pin: app.config.demoPin, accounts: demoAccounts(app) };
		return c.json(view);
	});
	return routes;
};
