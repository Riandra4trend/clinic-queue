import {
	doctorCreateSchema,
	ROLE,
	roomCreateSchema,
	scheduleCreateSchema,
	type TDoctorView,
	type TRoomView,
	type TScheduleView,
} from "@clinic-queue/contracts";
import { Hono } from "hono";
import type { TAppContext } from "../../app-context.ts";
import type { TCatalogActor } from "../../catalog/catalog-service.ts";
import { CONTEXT_KEY, type THonoContext, type THonoEnv } from "../../platform/http/hono-env.ts";
import { readJson } from "../../platform/http/validate.ts";
import { ROUTE } from "../route-patterns.ts";
import { requireRole, sessionOf } from "../staff-guard.ts";
import { staffActor } from "./staff-queue-routes.ts";

const adminOnly = requireRole([ROLE.ADMIN]);
const supervisors = requireRole([ROLE.ADMIN, ROLE.DESK]);

const catalogActor = (c: THonoContext): TCatalogActor => ({
	clinic: sessionOf(c).clinic,
	actor: staffActor(c),
	requestId: c.get(CONTEXT_KEY.REQUEST_ID),
});

export const staffAdminRoutes = (app: TAppContext): Hono<THonoEnv> => {
	const routes = new Hono<THonoEnv>();
	routes.get(ROUTE.DOCTORS, (c): Response => {
		const doctors: readonly TDoctorView[] = app.doctors.list(sessionOf(c).clinic.id);
		return c.json(doctors);
	});
	routes.post(ROUTE.DOCTORS, adminOnly, async (c): Promise<Response> => {
		const input = await readJson(c, doctorCreateSchema);
		return c.json(app.catalog.createDoctor(catalogActor(c), input), 201);
	});
	routes.get(ROUTE.ROOMS, (c): Response => {
		const rooms: readonly TRoomView[] = app.rooms.list(sessionOf(c).clinic.id);
		return c.json(rooms);
	});
	routes.post(ROUTE.ROOMS, adminOnly, async (c): Promise<Response> => {
		const input = await readJson(c, roomCreateSchema);
		return c.json(app.catalog.createRoom(catalogActor(c), input), 201);
	});
	routes.get(ROUTE.SCHEDULES, (c): Response => {
		const schedules: readonly TScheduleView[] = app.catalog.schedules(sessionOf(c).clinic);
		return c.json(schedules);
	});
	routes.post(ROUTE.SCHEDULES, adminOnly, async (c): Promise<Response> => {
		const input = await readJson(c, scheduleCreateSchema);
		return c.json(app.catalog.createSchedule(catalogActor(c), input), 201);
	});
	routes.get(ROUTE.AUDIT, supervisors, (c): Response => c.json(app.activity.audit(sessionOf(c).clinic.id)));
	routes.get(ROUTE.NO_SHOW_INSIGHTS, (c): Response => c.json(app.insights.noShow(sessionOf(c).clinic)));
	routes.get(ROUTE.WAIT_INSIGHTS, (c): Response => c.json(app.insights.wait(sessionOf(c).clinic)));
	return routes;
};
