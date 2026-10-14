import {
	ACTOR_TYPE,
	AUDIT_ACTION,
	QUERY_PARAM,
	ROLE,
	serviceDateSchema,
	type TStaffQueueView,
} from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import { Hono } from "hono";
import { z } from "zod";
import type { TAppContext } from "../../app-context.ts";
import { AUDIT_TARGET } from "../../audit/audit-log.ts";
import { CONTEXT_KEY, type THonoContext, type THonoEnv } from "../../platform/http/hono-env.ts";
import { parseWith } from "../../platform/http/validate.ts";
import { QUEUE_COMMAND, type TQueueCommand } from "../../queue/queue-commands.ts";
import type { TActor } from "../../queue/queue-types.ts";
import { CHANNEL } from "../../realtime/broadcaster.ts";
import type { TQueueChange } from "../../realtime/queue-fanout.ts";
import { ROUTE, ROUTE_PARAM } from "../route-patterns.ts";
import { snapshotStream } from "../sse.ts";
import { requireRole, sessionOf } from "../staff-guard.ts";
import { commandDetails, roomCommand, ticketCommand } from "./queue-commands-from-http.ts";

const seqSchema = z.coerce.number().int().min(0).nullable();

export const staffActor = (c: THonoContext): TActor => ({
	type: ACTOR_TYPE.STAFF,
	id: sessionOf(c).staff.id,
});

export const staffQueueRoutes = (app: TAppContext): Hono<THonoEnv> => {
	const routes = new Hono<THonoEnv>();
	const run = (c: THonoContext, command: TQueueCommand, targetType: string, targetId: string): Response => {
		const session = sessionOf(c);
		const result = app.queue.execute({
			clinic: session.clinic,
			command,
			actor: staffActor(c),
			requestId: c.get(CONTEXT_KEY.REQUEST_ID),
			audit: { action: AUDIT_ACTION.QUEUE_ACTION, targetType, targetId, details: commandDetails(command) },
		});
		const view: TStaffQueueView = app.reader.staff(session.clinic, result.state);
		return c.json(view);
	};
	routes.get(ROUTE.QUEUE, (c): Response => {
		const session = sessionOf(c);
		return c.json(app.reader.staff(session.clinic, app.queue.current(session.clinic)));
	});
	routes.get(ROUTE.QUEUE_STREAM, (c): Response => {
		const clinic = sessionOf(c).clinic;
		return snapshotStream<TStaffQueueView>(c, {
			channel: CHANNEL.staff(clinic.id),
			broadcaster: app.fanout.broadcaster,
			logger: c.get(CONTEXT_KEY.LOGGER),
			initial: (): TStaffQueueView => app.reader.staff(clinic, app.queue.current(clinic)),
			project: (change: TQueueChange): TStaffQueueView => app.reader.staff(change.clinic, change.state),
			seqOf: (view: TStaffQueueView): number => view.seq,
		});
	});
	routes.get(ROUTE.QUEUE_REPLAY, (c): Response => {
		const clinic = sessionOf(c).clinic;
		const date = parseWith(serviceDateSchema, c.req.query(QUERY_PARAM.DATE) ?? app.queue.today(clinic));
		const seq = parseWith(seqSchema, c.req.query(QUERY_PARAM.SEQ) ?? null);
		return c.json(app.replay.at(clinic, date, seq));
	});
	routes.post(ROUTE.ROOM_ACTION, (c): Response => {
		const roomId = c.req.param(ROUTE_PARAM.ROOM_ID);
		const action = c.req.param(ROUTE_PARAM.ACTION);
		return run(c, roomCommand(action, roomId, sessionOf(c)), AUDIT_TARGET.ROOM, roomId);
	});
	routes.post(ROUTE.TICKET_ACTION, async (c): Promise<Response> => {
		const ticketId = c.req.param(ROUTE_PARAM.TICKET_ID);
		const action = c.req.param(ROUTE_PARAM.ACTION);
		const body: unknown = await c.req.json().catch((): null => null);
		return run(
			c,
			ticketCommand(action, ticketId, G.isNullable(body) ? {} : body),
			AUDIT_TARGET.TICKET,
			ticketId,
		);
	});
	routes.post(
		ROUTE.CLOSE_DAY,
		requireRole([ROLE.ADMIN]),
		(c): Response =>
			run(c, { type: QUEUE_COMMAND.CLOSE_DAY }, AUDIT_TARGET.QUEUE, app.queue.today(sessionOf(c).clinic)),
	);
	return routes;
};
