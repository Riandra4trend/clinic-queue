import { ORDER_BASIS, type QUEUE_EVENT, TICKET_STATUS, type TTicketStatus } from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import { isTerminal } from "./ordering.ts";
import type { TEventByType, TQueueState, TTicket } from "./queue-types.ts";
import { releaseRoomIfActive, updateLiveTicket } from "./reducer-helpers.ts";

export const onTicketSkipped = (
	state: TQueueState,
	event: TEventByType<typeof QUEUE_EVENT.TICKET_SKIPPED>,
): TQueueState => {
	const ticket = state.tickets[event.payload.ticketId];
	if (G.isNullable(ticket) || isTerminal(ticket.status)) {
		return state;
	}
	const skipped = updateLiveTicket(
		state,
		ticket.ticketId,
		event,
		(current: TTicket): TTicket => ({
			...current,
			status: TICKET_STATUS.WAITING,
			orderBasis: ORDER_BASIS.REQUEUED,
			sortKey: event.payload.sortKey,
			orderSeq: event.payload.orderSeq,
			skips: current.skips + 1,
		}),
	);
	return releaseRoomIfActive(skipped, ticket.roomId, ticket.ticketId);
};

export const onServiceStarted = (
	state: TQueueState,
	event: TEventByType<typeof QUEUE_EVENT.SERVICE_STARTED>,
): TQueueState =>
	updateLiveTicket(
		state,
		event.payload.ticketId,
		event,
		(ticket: TTicket): TTicket => ({
			...ticket,
			status: TICKET_STATUS.IN_SERVICE,
			startedAt: event.at,
		}),
	);

export const onTicketTransferred = (
	state: TQueueState,
	event: TEventByType<typeof QUEUE_EVENT.TICKET_TRANSFERRED>,
): TQueueState => {
	const { ticketId, fromRoomId, toRoomId } = event.payload;
	if (G.isNullable(state.rooms[toRoomId])) {
		return state;
	}
	const moved = updateLiveTicket(
		state,
		ticketId,
		event,
		(ticket: TTicket): TTicket => ({
			...ticket,
			roomId: toRoomId,
			status: TICKET_STATUS.WAITING,
			orderBasis: ORDER_BASIS.TRANSFERRED,
			orderSeq: event.seq,
			calledAt: null,
			startedAt: null,
		}),
	);
	return moved === state ? state : releaseRoomIfActive(moved, fromRoomId, ticketId);
};

export const finishTicket = (
	state: TQueueState,
	event: TEventByType<
		| typeof QUEUE_EVENT.TICKET_COMPLETED
		| typeof QUEUE_EVENT.TICKET_NO_SHOW
		| typeof QUEUE_EVENT.TICKET_CANCELLED
	>,
	status: TTicketStatus,
): TQueueState => {
	const ticket = state.tickets[event.payload.ticketId];
	if (G.isNullable(ticket) || isTerminal(ticket.status)) {
		return state;
	}
	const finished = updateLiveTicket(
		state,
		ticket.ticketId,
		event,
		(current: TTicket): TTicket => ({
			...current,
			status,
			endedAt: event.at,
		}),
	);
	return releaseRoomIfActive(finished, ticket.roomId, ticket.ticketId);
};
