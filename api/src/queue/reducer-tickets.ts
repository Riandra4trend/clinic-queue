import { ORDER_BASIS, type QUEUE_EVENT, TICKET_STATUS } from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import type { TEventByType, TQueueState, TRoomState, TTicket } from "./queue-types.ts";
import { putTicket, updateLiveTicket, updateRoom, withHistory } from "./reducer-helpers.ts";

const WALK_IN_LINE_BASES: readonly string[] = [
	ORDER_BASIS.WALK_IN_SLOT,
	ORDER_BASIS.WALK_IN_OVERFLOW,
	ORDER_BASIS.LATE_APPOINTMENT,
];

export const onTicketIssued = (
	state: TQueueState,
	event: TEventByType<typeof QUEUE_EVENT.TICKET_ISSUED>,
): TQueueState => {
	const payload = event.payload;
	const room = state.rooms[payload.roomId];
	if (G.isNullable(room) || G.isNotNullable(state.tickets[payload.ticketId])) {
		return state;
	}
	const ticket: TTicket = {
		ticketId: payload.ticketId,
		number: payload.number,
		roomId: payload.roomId,
		kind: payload.kind,
		status: TICKET_STATUS.WAITING,
		appointmentId: payload.appointmentId,
		scheduledAt: payload.scheduledAt,
		patientRef: payload.patientRef,
		initials: payload.initials,
		issuedAt: event.at,
		issueSeq: event.seq,
		orderBasis: payload.orderBasis,
		slotKey: payload.slotKey,
		sortKey: payload.slotKey,
		orderSeq: event.seq,
		flags: [],
		recalls: 0,
		skips: 0,
		calledAt: null,
		startedAt: null,
		endedAt: null,
		history: [],
	};
	const joinsWalkInLine = A.includes(WALK_IN_LINE_BASES, payload.orderBasis);
	const withRoom = updateRoom(
		state,
		room.roomId,
		(current: TRoomState): TRoomState => ({
			...current,
			walkInSlots: G.isNullable(payload.takenSlot)
				? current.walkInSlots
				: A.append(current.walkInSlots, payload.takenSlot),
			lastWalkInKey: joinsWalkInLine ? payload.slotKey : current.lastWalkInKey,
		}),
	);
	const counters = D.set(
		withRoom.counters,
		room.ticketPrefix,
		(withRoom.counters[room.ticketPrefix] ?? 0) + 1,
	);
	return putTicket({ ...withRoom, counters }, withHistory(ticket, event));
};

export const onPriorityFlagged = (
	state: TQueueState,
	event: TEventByType<typeof QUEUE_EVENT.PRIORITY_FLAGGED>,
): TQueueState =>
	updateLiveTicket(
		state,
		event.payload.ticketId,
		event,
		(ticket: TTicket): TTicket => ({
			...ticket,
			sortKey: event.payload.sortKey,
			flags: A.append(ticket.flags, {
				flag: event.payload.flag,
				reason: event.payload.reason,
				offsetMinutes: event.payload.offsetMinutes,
				at: event.at,
				actorId: event.actor.id,
			}),
		}),
	);

export const onTicketCalled = (
	state: TQueueState,
	event: TEventByType<typeof QUEUE_EVENT.TICKET_CALLED>,
): TQueueState => {
	const { ticketId, roomId } = event.payload;
	const called = updateLiveTicket(
		state,
		ticketId,
		event,
		(ticket: TTicket): TTicket => ({
			...ticket,
			roomId,
			status: TICKET_STATUS.CALLED,
			calledAt: event.at,
		}),
	);
	return called === state
		? state
		: {
				...updateRoom(
					called,
					roomId,
					(room: TRoomState): TRoomState => ({ ...room, activeTicketId: ticketId }),
				),
				calls: A.append(called.calls, { seq: event.seq, at: event.at, ticketId, roomId, recall: false }),
			};
};

export const onTicketRecalled = (
	state: TQueueState,
	event: TEventByType<typeof QUEUE_EVENT.TICKET_RECALLED>,
): TQueueState => {
	const recalled = updateLiveTicket(
		state,
		event.payload.ticketId,
		event,
		(ticket: TTicket): TTicket => ({
			...ticket,
			recalls: ticket.recalls + 1,
			calledAt: event.at,
		}),
	);
	const ticket = recalled.tickets[event.payload.ticketId];
	return recalled === state || G.isNullable(ticket)
		? state
		: {
				...recalled,
				calls: A.append(recalled.calls, {
					seq: event.seq,
					at: event.at,
					ticketId: ticket.ticketId,
					roomId: ticket.roomId,
					recall: true,
				}),
			};
};
