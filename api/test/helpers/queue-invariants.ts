import { ORDER_BASIS, QUEUE_EVENT, TICKET_STATUS, type TOrderBasis } from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import { expect } from "vitest";
import { isActive, isTerminal, positionOf, waitingInRoom } from "../../src/queue/ordering.ts";
import type { TQueueEvent, TQueueState, TRoomState, TTicket } from "../../src/queue/queue-types.ts";
import { applyEvent } from "../../src/queue/reducer.ts";

const WALK_IN_LINE: readonly TOrderBasis[] = [
	ORDER_BASIS.WALK_IN_SLOT,
	ORDER_BASIS.WALK_IN_OVERFLOW,
	ORDER_BASIS.LATE_APPOINTMENT,
];

const TERMINAL_EVENTS: readonly string[] = [
	QUEUE_EVENT.TICKET_COMPLETED,
	QUEUE_EVENT.TICKET_NO_SHOW,
	QUEUE_EVENT.TICKET_CANCELLED,
	QUEUE_EVENT.DAY_CLOSED,
];

const tickets = (state: TQueueState): readonly TTicket[] => D.values(state.tickets);

const lexicallySmaller = (left: TTicket, right: TTicket): boolean =>
	(left.sortKey - right.sortKey || left.orderSeq - right.orderSeq || left.issueSeq - right.issueSeq) < 0;

export const expectStructure = (state: TQueueState): void => {
	const numbers = A.map(tickets(state), (ticket: TTicket): string => ticket.number);
	expect(A.length(A.uniq(numbers))).toBe(A.length(numbers));
	A.forEach(D.values(state.rooms), (room: TRoomState): void => {
		const active = A.filter(
			tickets(state),
			(ticket: TTicket): boolean => ticket.roomId === room.roomId && isActive(ticket.status),
		);
		expect(A.length(active)).toBeLessThanOrEqual(1);
		expect(A.head(active)?.ticketId ?? null).toBe(room.activeTicketId);
	});
};

export const expectTerminalUnchanged = (before: TQueueState, after: TQueueState): void => {
	A.forEach(tickets(before), (ticket: TTicket): void => {
		if (isTerminal(ticket.status)) {
			expect(after.tickets[ticket.ticketId]).toEqual(ticket);
		}
	});
};

export const expectCallsTakeTheHead = (before: TQueueState, events: readonly TQueueEvent[]): void => {
	A.reduce(events, before, (state: TQueueState, event: TQueueEvent): TQueueState => {
		if (event.type === QUEUE_EVENT.TICKET_CALLED) {
			const waiting = A.filter(
				tickets(state),
				(ticket: TTicket): boolean =>
					ticket.roomId === event.payload.roomId && ticket.status === TICKET_STATUS.WAITING,
			);
			const head = A.reduce(
				waiting,
				waiting[0] as TTicket,
				(best: TTicket, ticket: TTicket): TTicket => (lexicallySmaller(ticket, best) ? ticket : best),
			);
			expect(event.payload.ticketId).toBe(head.ticketId);
		}
		return applyEvent(state, event);
	});
};

export const expectFirstComeFirstServed = (state: TQueueState): void => {
	A.forEach(D.keys(state.rooms), (roomId: string): void => {
		const line = A.filter(
			waitingInRoom(state, roomId),
			(ticket: TTicket): boolean => A.includes(WALK_IN_LINE, ticket.orderBasis) && A.isEmpty(ticket.flags),
		);
		const issued = A.map(line, (ticket: TTicket): number => ticket.issueSeq);
		expect(issued).toEqual(A.sort(issued, (left: number, right: number): number => left - right));
	});
};

export const expectBookingsKeepPriority = (state: TQueueState): void => {
	A.forEach(D.keys(state.rooms), (roomId: string): void => {
		const waiting = waitingInRoom(state, roomId);
		const bookings = A.filter(
			waiting,
			(ticket: TTicket): boolean => ticket.orderBasis === ORDER_BASIS.APPOINTMENT,
		);
		const walkIns = A.filter(
			waiting,
			(ticket: TTicket): boolean => A.includes(WALK_IN_LINE, ticket.orderBasis) && A.isEmpty(ticket.flags),
		);
		A.forEach(bookings, (booking: TTicket): void => {
			A.forEach(walkIns, (walkIn: TTicket): void => {
				if (walkIn.issuedAt > (booking.scheduledAt ?? Number.POSITIVE_INFINITY)) {
					expect(positionOf(state, booking) ?? 0).toBeLessThan(positionOf(state, walkIn) ?? 0);
				}
			});
		});
	});
};

export const expectFlagAndSkipRules = (
	before: TQueueState,
	after: TQueueState,
	events: readonly TQueueEvent[],
): void => {
	A.forEach(events, (event: TQueueEvent): void => {
		if (event.type === QUEUE_EVENT.PRIORITY_FLAGGED) {
			const old = before.tickets[event.payload.ticketId] as TTicket;
			const now = after.tickets[event.payload.ticketId] as TTicket;
			expect(event.payload.reason.length).toBeGreaterThanOrEqual(3);
			if (now.status === TICKET_STATUS.WAITING && now.roomId === old.roomId) {
				expect(positionOf(after, now) ?? 0).toBeLessThanOrEqual(positionOf(before, old) ?? 0);
			}
		}
		if (event.type === QUEUE_EVENT.TICKET_SKIPPED) {
			const old = before.tickets[event.payload.ticketId] as TTicket;
			const others = A.length(waitingInRoom(before, old.roomId));
			const expected = Math.min(before.policy.requeuePlaces, others) + 1;
			expect(positionOf(after, after.tickets[old.ticketId] as TTicket)).toBe(expected);
		}
	});
};

export const expectExactlyOneEnding = (state: TQueueState, log: readonly TQueueEvent[]): void => {
	const issuedIds = A.filterMap(log, (event: TQueueEvent): string | undefined =>
		event.type === QUEUE_EVENT.TICKET_ISSUED ? event.payload.ticketId : undefined,
	);
	expect(A.length(A.uniq(issuedIds))).toBe(A.length(issuedIds));
	expect(A.length(issuedIds)).toBe(A.length(tickets(state)));
	A.forEach(tickets(state), (ticket: TTicket): void => {
		expect(isTerminal(ticket.status)).toBe(true);
		const endings = A.filter(ticket.history, (entry): boolean => A.includes(TERMINAL_EVENTS, entry.type));
		expect(A.length(endings)).toBe(1);
		expect(G.isNotNullable(ticket.endedAt)).toBe(true);
	});
};
