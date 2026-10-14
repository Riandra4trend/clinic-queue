import type {
	TDisplayCall,
	TDisplayCurrent,
	TDisplayRoom,
	TDisplayTicket,
	TDisplayView,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { activeTicketOf, waitingInRoom } from "../queue/ordering.ts";
import type { TCallRecord, TQueueState, TRoomState, TTicket } from "../queue/queue-types.ts";
import { doctorNameOf, roomPhase, roomsOf, type TProjectionContext } from "./projection-context.ts";

export const DISPLAY_NEXT_COUNT = 4;
export const DISPLAY_RECENT_CALLS = 6;

const publicTicket = (ticket: TTicket): TDisplayTicket => ({
	number: ticket.number,
	initials: ticket.initials,
});

const currentOf = (state: TQueueState, room: TRoomState): TDisplayCurrent | null => {
	const active = activeTicketOf(state, room.roomId);
	return G.isNullable(active)
		? null
		: {
				...publicTicket(active),
				status: active.status,
				calledAt: active.calledAt ?? state.lastAt,
				recalls: active.recalls,
			};
};

const displayRoom = (state: TQueueState, room: TRoomState, context: TProjectionContext): TDisplayRoom => {
	const waiting = waitingInRoom(state, room.roomId);
	return {
		roomId: room.roomId,
		roomName: room.roomName,
		doctorName: doctorNameOf(context, room),
		phase: roomPhase(room),
		current: currentOf(state, room),
		next: A.map(A.take(waiting, DISPLAY_NEXT_COUNT), publicTicket),
		waitingCount: A.length(waiting),
	};
};

const displayCall = (state: TQueueState, call: TCallRecord): TDisplayCall | undefined => {
	const ticket = state.tickets[call.ticketId];
	const room = state.rooms[call.roomId];
	return G.isNullable(ticket) || G.isNullable(room)
		? undefined
		: { seq: call.seq, number: ticket.number, roomName: room.roomName, at: call.at, recall: call.recall };
};

export const toDisplayView = (
	state: TQueueState,
	context: TProjectionContext,
	roomFilter: readonly string[] = [],
): TDisplayView => {
	const rooms = A.filter(
		roomsOf(state),
		(room: TRoomState): boolean => A.isEmpty(roomFilter) || A.includes(roomFilter, room.roomId),
	);
	const shownRoomIds = A.map(rooms, (room: TRoomState): string => room.roomId);
	const calls = A.filter(state.calls, (call: TCallRecord): boolean => A.includes(shownRoomIds, call.roomId));
	return {
		clinicName: context.clinicName,
		serviceDate: state.serviceDate ?? "",
		now: context.now,
		seq: state.seq,
		rooms: A.map(rooms, (room: TRoomState): TDisplayRoom => displayRoom(state, room, context)),
		recentCalls: A.filterMap(
			A.take(A.reverse(calls), DISPLAY_RECENT_CALLS),
			(call: TCallRecord): TDisplayCall | undefined => displayCall(state, call),
		),
	};
};
