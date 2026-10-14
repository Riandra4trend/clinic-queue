import {
	NOTIFICATION_KIND,
	QUEUE_EVENT,
	TICKET_STATUS,
	type TNotificationKind,
} from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { positionOf } from "../queue/ordering.ts";
import type { TQueueEvent, TQueueState, TTicket } from "../queue/queue-types.ts";

export type TNotificationIntent = {
	kind: TNotificationKind;
	ticketId: string;
	dedupeKey: string;
	number: string;
	roomName: string;
	position: number | null;
};

const intentFor = (
	state: TQueueState,
	ticketId: string,
	kind: TNotificationKind,
	dedupeSuffix: string,
): TNotificationIntent | undefined => {
	const ticket = state.tickets[ticketId];
	const room = G.isNullable(ticket) ? undefined : state.rooms[ticket.roomId];
	return G.isNullable(ticket) || G.isNullable(room)
		? undefined
		: {
				kind,
				ticketId,
				dedupeKey: `${ticketId}:${kind}:${dedupeSuffix}`,
				number: ticket.number,
				roomName: room.roomName,
				position: positionOf(state, ticket),
			};
};

const fromEvent = (after: TQueueState, event: TQueueEvent): TNotificationIntent | undefined =>
	match(event)
		.with({ type: QUEUE_EVENT.TICKET_ISSUED }, (issued): TNotificationIntent | undefined =>
			intentFor(after, issued.payload.ticketId, NOTIFICATION_KIND.CHECKED_IN, String(issued.seq)),
		)
		.with({ type: QUEUE_EVENT.TICKET_CALLED }, (called): TNotificationIntent | undefined =>
			intentFor(after, called.payload.ticketId, NOTIFICATION_KIND.CALLED, String(called.seq)),
		)
		.with({ type: QUEUE_EVENT.TICKET_RECALLED }, (recalled): TNotificationIntent | undefined =>
			intentFor(after, recalled.payload.ticketId, NOTIFICATION_KIND.RECALLED, String(recalled.seq)),
		)
		.with({ type: QUEUE_EVENT.TICKET_TRANSFERRED }, (moved): TNotificationIntent | undefined =>
			intentFor(after, moved.payload.ticketId, NOTIFICATION_KIND.TRANSFERRED, String(moved.seq)),
		)
		.otherwise((): undefined => undefined);

const nearNow = (before: TQueueState, after: TQueueState, ticket: TTicket): boolean => {
	const limit = after.policy.nearPosition;
	const now = positionOf(after, ticket);
	const previous = before.tickets[ticket.ticketId];
	const was = G.isNullable(previous) ? null : positionOf(before, previous);
	return G.isNotNullable(now) && now <= limit && (G.isNullable(was) || was > limit);
};

const nearIntents = (before: TQueueState, after: TQueueState): readonly TNotificationIntent[] =>
	A.filterMap(D.values(after.tickets), (ticket: TTicket): TNotificationIntent | undefined =>
		ticket.status === TICKET_STATUS.WAITING && nearNow(before, after, ticket)
			? intentFor(after, ticket.ticketId, NOTIFICATION_KIND.POSITION_NEAR, String(ticket.skips))
			: undefined,
	);

export const planQueueNotifications = (
	before: TQueueState,
	after: TQueueState,
	events: readonly TQueueEvent[],
): readonly TNotificationIntent[] => {
	const direct = A.filterMap(events, (event: TQueueEvent): TNotificationIntent | undefined =>
		fromEvent(after, event),
	);
	const issuedNow = A.filterMap(direct, (intent: TNotificationIntent): string | undefined =>
		intent.kind === NOTIFICATION_KIND.CHECKED_IN ? intent.ticketId : undefined,
	);
	const near = A.reject(nearIntents(before, after), (intent: TNotificationIntent): boolean =>
		A.includes(issuedNow, intent.ticketId),
	);
	return A.concat(direct, near);
};
