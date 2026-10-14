import {
	ACTIVE_TICKET_STATUSES,
	PRIORITY_FLAG,
	TERMINAL_TICKET_STATUSES,
	TICKET_STATUS,
	type TQueuePolicy,
	type TTicketStatus,
} from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import type { TQueueState, TTicket } from "./queue-types.ts";

export const DEFAULT_POLICY: TQueuePolicy = {
	graceMinutes: 10,
	priorityOffsetMinutes: {
		[PRIORITY_FLAG.ELDERLY]: 20,
		[PRIORITY_FLAG.PREGNANT]: 20,
		[PRIORITY_FLAG.DISABILITY]: 20,
		[PRIORITY_FLAG.URGENT]: 120,
	},
	requeuePlaces: 3,
	maxRecalls: 2,
	maxSkips: 2,
	nearPosition: 3,
};

export const isTerminal = (status: TTicketStatus): boolean => A.includes(TERMINAL_TICKET_STATUSES, status);

export const isActive = (status: TTicketStatus): boolean => A.includes(ACTIVE_TICKET_STATUSES, status);

export const compareTickets = (left: TTicket, right: TTicket): number =>
	left.sortKey - right.sortKey || left.orderSeq - right.orderSeq || left.issueSeq - right.issueSeq;

export const waitingInRoom = (state: TQueueState, roomId: string): readonly TTicket[] =>
	A.sort(
		A.filter(
			D.values(state.tickets),
			(ticket: TTicket): boolean => ticket.roomId === roomId && ticket.status === TICKET_STATUS.WAITING,
		),
		compareTickets,
	);

export const nextInRoom = (state: TQueueState, roomId: string): TTicket | undefined =>
	A.head(waitingInRoom(state, roomId)) ?? undefined;

export const positionOf = (state: TQueueState, ticket: TTicket): number | null => {
	if (ticket.status !== TICKET_STATUS.WAITING) {
		return null;
	}
	const index = A.getIndexBy(
		waitingInRoom(state, ticket.roomId),
		(candidate: TTicket): boolean => candidate.ticketId === ticket.ticketId,
	);
	return G.isNullable(index) ? null : index + 1;
};

export const activeTicketOf = (state: TQueueState, roomId: string): TTicket | undefined => {
	const activeId = state.rooms[roomId]?.activeTicketId;
	return G.isNullable(activeId) ? undefined : state.tickets[activeId];
};

export const flagOffsetMinutes = (ticket: TTicket): number =>
	A.reduce(ticket.flags, 0, (largest: number, flag): number => Math.max(largest, flag.offsetMinutes));

export const ticketsOf = (state: TQueueState): readonly TTicket[] =>
	A.sort(D.values(state.tickets), (left: TTicket, right: TTicket): number => left.issueSeq - right.issueSeq);
