import {
	ERROR_CODE,
	QUERY_PARAM,
	remindersSchema,
	serviceDateSchema,
	type TAppointmentView,
	type TCheckInResult,
	type TStatusLinkView,
	walkInSchema,
} from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import { Hono } from "hono";
import type { TAppContext } from "../../app-context.ts";
import { appError } from "../../platform/errors.ts";
import { CONTEXT_KEY, type THonoEnv } from "../../platform/http/hono-env.ts";
import { parseWith, readJson } from "../../platform/http/validate.ts";
import { emptyQueueState } from "../../queue/reducer.ts";
import { ROUTE, ROUTE_PARAM } from "../route-patterns.ts";
import { sessionOf } from "../staff-guard.ts";
import { staffActor } from "./staff-queue-routes.ts";

export const staffDeskRoutes = (app: TAppContext): Hono<THonoEnv> => {
	const routes = new Hono<THonoEnv>();
	routes.get(ROUTE.APPOINTMENTS, (c): Response => {
		const clinic = sessionOf(c).clinic;
		const date = parseWith(serviceDateSchema, c.req.query(QUERY_PARAM.DATE) ?? app.queue.today(clinic));
		const state = date === app.queue.today(clinic) ? app.queue.current(clinic) : emptyQueueState();
		const views: readonly TAppointmentView[] = app.appointmentViews.forDate(clinic, date, state);
		return c.json(views);
	});
	routes.post(ROUTE.APPOINTMENT_CHECK_IN, (c): Response => {
		const clinic = sessionOf(c).clinic;
		const appointment = app.appointments.findById(clinic.id, c.req.param(ROUTE_PARAM.APPOINTMENT_ID));
		if (G.isNullable(appointment)) {
			throw appError(ERROR_CODE.APPOINTMENT_NOT_FOUND);
		}
		const result: TCheckInResult = app.checkIns.appointment(
			{ clinic, actor: staffActor(c), requestId: c.get(CONTEXT_KEY.REQUEST_ID) },
			appointment,
		);
		return c.json(result, 201);
	});
	routes.post(ROUTE.WALK_INS, async (c): Promise<Response> => {
		const clinic = sessionOf(c).clinic;
		const input = await readJson(c, walkInSchema);
		const result: TCheckInResult = app.checkIns.walkIn({
			clinic,
			actor: staffActor(c),
			requestId: c.get(CONTEXT_KEY.REQUEST_ID),
			roomId: input.roomId,
			patient: {
				fullName: input.fullName,
				phone: input.phone,
				birthYear: input.birthYear,
				whatsappConsent: input.whatsappConsent,
			},
			priority: input.priority,
		});
		return c.json(result, 201);
	});
	routes.get(ROUTE.TICKET_STATUS_LINK, (c): Response => {
		const clinic = sessionOf(c).clinic;
		const state = app.queue.current(clinic);
		const ticket = state.tickets[c.req.param(ROUTE_PARAM.TICKET_ID)];
		if (G.isNullable(ticket) || G.isNullable(state.serviceDate)) {
			throw appError(ERROR_CODE.TICKET_NOT_FOUND);
		}
		const link = app.links.issue(clinic, {
			serviceDate: state.serviceDate,
			ticketId: ticket.ticketId,
			appointmentId: ticket.appointmentId,
		});
		const view: TStatusLinkView = {
			ticketNumber: ticket.number,
			statusToken: link.token,
			expiresAt: link.expiresAt,
		};
		return c.json(view);
	});
	routes.get(ROUTE.CHECK_IN_QR, (c): Response => c.json(app.selfCheckIn.qr(sessionOf(c).clinic)));
	routes.get(ROUTE.OUTBOX, (c): Response => c.json(app.activity.outbox(sessionOf(c).clinic.id)));
	routes.post(ROUTE.REMINDERS, async (c): Promise<Response> => {
		const input = await readJson(c, remindersSchema);
		return c.json(
			app.reminders.send(sessionOf(c).clinic, input.date, staffActor(c), c.get(CONTEXT_KEY.REQUEST_ID)),
		);
	});
	return routes;
};
