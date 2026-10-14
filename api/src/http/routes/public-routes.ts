import {
	ACTOR_TYPE,
	BOOKING_CHANNEL,
	bookingSchema,
	ERROR_CODE,
	idSchema,
	QUERY_PARAM,
	serviceDateSchema,
	type TClinicSummary,
	type TDisplayView,
	toServiceDate,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { Hono } from "hono";
import type { TAppContext } from "../../app-context.ts";
import { type TClinic, toClinicSummary } from "../../catalog/clinic-repo.ts";
import { appError } from "../../platform/errors.ts";
import { CONTEXT_KEY, type THonoContext, type THonoEnv } from "../../platform/http/hono-env.ts";
import { parseWith, readJson } from "../../platform/http/validate.ts";
import type { TActor } from "../../queue/queue-types.ts";
import { CHANNEL } from "../../realtime/broadcaster.ts";
import type { TQueueChange } from "../../realtime/queue-fanout.ts";
import { ROUTE, ROUTE_PARAM } from "../route-patterns.ts";
import { snapshotStream } from "../sse.ts";

const LIST_SEPARATOR = ",";
const PATIENT: TActor = { type: ACTOR_TYPE.PATIENT, id: null };

export const clinicBySlug = (app: TAppContext, c: THonoContext): TClinic => {
	const clinic = app.clinics.findBySlug(c.req.param(ROUTE_PARAM.SLUG) ?? "");
	if (G.isNullable(clinic)) {
		throw appError(ERROR_CODE.CLINIC_NOT_FOUND);
	}
	return clinic;
};

const roomFilterOf = (c: THonoContext): readonly string[] =>
	A.filter(
		(c.req.query(QUERY_PARAM.ROOMS) ?? "").split(LIST_SEPARATOR),
		(room: string): boolean => room.length > 0,
	);

export const publicRoutes = (app: TAppContext): Hono<THonoEnv> => {
	const routes = new Hono<THonoEnv>();
	routes.get(ROUTE.PUBLIC_CLINICS, (c): Response => {
		const clinics: readonly TClinicSummary[] = A.map(app.clinics.list(), toClinicSummary);
		return c.json(clinics);
	});
	routes.get(ROUTE.PUBLIC_CLINIC, (c): Response => c.json(app.catalog.publicView(clinicBySlug(app, c))));
	routes.get(ROUTE.PUBLIC_SLOTS, (c): Response => {
		const clinic = clinicBySlug(app, c);
		const doctorId = parseWith(idSchema, c.req.query(QUERY_PARAM.DOCTOR));
		const date = parseWith(
			serviceDateSchema,
			c.req.query(QUERY_PARAM.DATE) ?? toServiceDate(app.clock(), clinic.timezone),
		);
		return c.json(app.slots.forDoctor(clinic, doctorId, date));
	});
	routes.post(ROUTE.PUBLIC_BOOK, async (c): Promise<Response> => {
		const clinic = clinicBySlug(app, c);
		const input = await readJson(c, bookingSchema);
		const confirmation = app.booking.book({
			clinic,
			input,
			channel: BOOKING_CHANNEL.ONLINE,
			actor: PATIENT,
			requestId: c.get(CONTEXT_KEY.REQUEST_ID),
		});
		app.dispatcher.schedule();
		return c.json(confirmation, 201);
	});
	routes.get(ROUTE.PUBLIC_DISPLAY, (c): Response => {
		const clinic = clinicBySlug(app, c);
		const view: TDisplayView = app.reader.display(clinic, app.queue.current(clinic), roomFilterOf(c));
		return c.json(view);
	});
	routes.get(ROUTE.PUBLIC_DISPLAY_STREAM, (c): Response => {
		const clinic = clinicBySlug(app, c);
		const rooms = roomFilterOf(c);
		return snapshotStream<TDisplayView>(c, {
			channel: CHANNEL.display(clinic.id),
			broadcaster: app.fanout.broadcaster,
			logger: c.get(CONTEXT_KEY.LOGGER),
			initial: (): TDisplayView => app.reader.display(clinic, app.queue.current(clinic), rooms),
			project: (change: TQueueChange): TDisplayView => app.reader.display(change.clinic, change.state, rooms),
			seqOf: (view: TDisplayView): number => view.seq,
		});
	});
	return routes;
};
