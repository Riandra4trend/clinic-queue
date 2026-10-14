import { A, D, G } from "@mobily/ts-belt";
import { isTerminal } from "./ordering.ts";
import type { TQueueEvent, TQueueState, TRoomState, TTicket } from "./queue-types.ts";

export const updateRoom = (
	state: TQueueState,
	roomId: string,
	update: (room: TRoomState) => TRoomState,
): TQueueState => {
	const room = state.rooms[roomId];
	return G.isNullable(room) ? state : { ...state, rooms: D.set(state.rooms, roomId, update(room)) };
};

export const putTicket = (state: TQueueState, ticket: TTicket): TQueueState => ({
	...state,
	tickets: D.set(state.tickets, ticket.ticketId, ticket),
});

export const withHistory = (ticket: TTicket, event: TQueueEvent): TTicket => ({
	...ticket,
	history: A.append(ticket.history, {
		seq: event.seq,
		at: event.at,
		type: event.type,
		roomId: ticket.roomId,
	}),
});

export const updateLiveTicket = (
	state: TQueueState,
	ticketId: string,
	event: TQueueEvent,
	update: (ticket: TTicket) => TTicket,
): TQueueState => {
	const ticket = state.tickets[ticketId];
	return G.isNullable(ticket) || isTerminal(ticket.status)
		? state
		: putTicket(state, withHistory(update(ticket), event));
};

export const releaseRoomIfActive = (state: TQueueState, roomId: string, ticketId: string): TQueueState =>
	updateRoom(
		state,
		roomId,
		(room: TRoomState): TRoomState =>
			room.activeTicketId === ticketId ? { ...room, activeTicketId: null } : room,
	);
