import {
	ERROR_CODE,
	QUERY_PARAM,
	selfCheckInSchema,
	type TCheckInResult,
	type TPatientStatusView,
} from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import { Hono } from "hono";
import { z } from "zod";
import type { TAppContext } from "../../app-context.ts";
import { appError } from "../../platform/errors.ts";
import { CONTEXT_KEY, type THonoContext, type THonoEnv } from "../../platform/http/hono-env.ts";
import { readJson } from "../../platform/http/validate.ts";
import { CHANNEL } from "../../realtime/broadcaster.ts";
import type { TQueueChange } from "../../realtime/queue-fanout.ts";
import { ROUTE } from "../route-patterns.ts";
import { snapshotStream } from "../sse.ts";

const cancelSchema = z.object({ token: z.string().min(16).max(1024) });

const tokenOf = (c: THonoContext): string => {
	const token = c.req.query(QUERY_PARAM.TOKEN);
	if (G.isNullable(token) || token.length === 0) {
		throw appError(ERROR_CODE.TOKEN_INVALID);
	}
	return token;
};

export const statusRoutes = (app: TAppContext): Hono<THonoEnv> => {
	const routes = new Hono<THonoEnv>();
	routes.get(ROUTE.STATUS, (c): Response => {
		const resolved = app.patientStatus.resolve(tokenOf(c));
		const view: TPatientStatusView = app.patientStatus.view(resolved);
		app.patientStatus.recordView(resolved, c.get(CONTEXT_KEY.REQUEST_ID));
		return c.json(view);
	});
	routes.get(ROUTE.STATUS_STREAM, (c): Response => {
		const resolved = app.patientStatus.resolve(tokenOf(c));
		app.patientStatus.recordView(resolved, c.get(CONTEXT_KEY.REQUEST_ID));
		return snapshotStream<TPatientStatusView>(c, {
			channel: CHANNEL.patient(resolved.clinic.id),
			broadcaster: app.fanout.broadcaster,
			logger: c.get(CONTEXT_KEY.LOGGER),
			initial: (): TPatientStatusView => app.patientStatus.view(resolved),
			project: (change: TQueueChange): TPatientStatusView | null =>
				change.state.serviceDate === resolved.claims.d && app.clock() < resolved.expiresAt
					? app.patientStatus.viewOfState(resolved, change.state)
					: null,
			seqOf: (view: TPatientStatusView): number => view.seq,
			expired: (): boolean => app.clock() >= resolved.expiresAt,
		});
	});
	routes.post(ROUTE.STATUS_CANCEL, async (c): Promise<Response> => {
		const input = await readJson(c, cancelSchema);
		const view = app.patientStatus.cancel(input.token, c.get(CONTEXT_KEY.REQUEST_ID));
		return c.json(view);
	});
	routes.post(ROUTE.SELF_CHECK_IN, async (c): Promise<Response> => {
		const input = await readJson(c, selfCheckInSchema);
		const result: TCheckInResult = app.selfCheckIn.checkIn(input, c.get(CONTEXT_KEY.REQUEST_ID));
		return c.json(result, 201);
	});
	return routes;
};
