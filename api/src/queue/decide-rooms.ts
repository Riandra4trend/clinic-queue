import { ERROR_CODE, MS_PER_MINUTE, ORDER_BASIS, QUEUE_EVENT, TICKET_KIND } from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { makeEvent } from "./event-factory.ts";
import { activeTicketOf, isTerminal, nextInRoom } from "./ordering.ts";
import {
	accept,
	reject,
	type TCheckInCommandFields,
	type TDecision,
	type TDecisionContext,
} from "./queue-commands.ts";
import type { TQueueState, TRoomState, TTicket } from "./queue-types.ts";
import { applyEvent } from "./reducer.ts";
import { assignWalkInSlot, isSlotFree, type TSlotAssignment } from "./walk-in-slots.ts";

const NUMBER_DIGITS = 3;

export const withRoom = (
	state: TQueueState,
	roomId: string,
	decideFor: (room: TRoomState) => TDecision,
): TDecision => {
	const room = state.rooms[roomId];
	return G.isNullable(room) ? reject(ERROR_CODE.ROOM_NOT_FOUND) : decideFor(room);
};

export const ticketNumber = (state: TQueueState, room: TRoomState): string =>
	`${room.ticketPrefix}-${String((state.counters[room.ticketPrefix] ?? 0) + 1).padStart(NUMBER_DIGITS, "0")}`;

export const isOnTime = (state: TQueueState, scheduledAt: number, at: number): boolean =>
	at <= scheduledAt + state.policy.graceMinutes * MS_PER_MINUTE;

const placementFor = (
	state: TQueueState,
	room: TRoomState,
	command: TCheckInCommandFields,
	at: number,
): TSlotAssignment => {
	const scheduledAt = command.scheduledAt;
	if (command.kind === TICKET_KIND.APPOINTMENT && G.isNotNullable(scheduledAt)) {
		return isOnTime(state, scheduledAt, at)
			? { slotKey: scheduledAt, takenSlot: null, orderBasis: ORDER_BASIS.APPOINTMENT }
			: assignWalkInSlot(room, at, ORDER_BASIS.LATE_APPOINTMENT);
	}
	return assignWalkInSlot(room, at, ORDER_BASIS.WALK_IN_SLOT);
};

const alreadyCheckedIn = (state: TQueueState, command: TCheckInCommandFields): boolean =>
	G.isNotNullable(state.tickets[command.ticketId]) ||
	(G.isNotNullable(command.appointmentId) &&
		A.some(
			D.values(state.tickets),
			(ticket: TTicket): boolean =>
				ticket.appointmentId === command.appointmentId && !isTerminal(ticket.status),
		));

export const decideCheckIn = (
	state: TQueueState,
	command: TCheckInCommandFields,
	context: TDecisionContext,
): TDecision =>
	withRoom(state, command.roomId, (room: TRoomState): TDecision => {
		if (alreadyCheckedIn(state, command)) {
			return reject(ERROR_CODE.ALREADY_CHECKED_IN);
		}
		const placement = placementFor(state, room, command, context.at);
		return accept([
			makeEvent(state, context, QUEUE_EVENT.TICKET_ISSUED, {
				ticketId: command.ticketId,
				number: ticketNumber(state, room),
				roomId: room.roomId,
				kind: command.kind,
				appointmentId: command.appointmentId,
				scheduledAt: command.scheduledAt,
				patientRef: command.patientRef,
				initials: command.initials,
				orderBasis: placement.orderBasis,
				slotKey: placement.slotKey,
				takenSlot: placement.takenSlot,
			}),
		]);
	});

export const decideCallNext = (state: TQueueState, roomId: string, context: TDecisionContext): TDecision =>
	withRoom(state, roomId, (room: TRoomState): TDecision => {
		if (!room.open) {
			return reject(ERROR_CODE.ROOM_NOT_OPEN);
		}
		if (G.isNotNullable(room.activeTicketId)) {
			return reject(ERROR_CODE.ROOM_BUSY);
		}
		const next = nextInRoom(state, roomId);
		return G.isNullable(next)
			? reject(ERROR_CODE.QUEUE_EMPTY)
			: accept([makeEvent(state, context, QUEUE_EVENT.TICKET_CALLED, { ticketId: next.ticketId, roomId })]);
	});

export const decideCompleteAndCallNext = (
	state: TQueueState,
	roomId: string,
	context: TDecisionContext,
): TDecision =>
	withRoom(state, roomId, (room: TRoomState): TDecision => {
		if (!room.open) {
			return reject(ERROR_CODE.ROOM_NOT_OPEN);
		}
		const active = activeTicketOf(state, roomId);
		if (G.isNullable(active)) {
			return decideCallNext(state, roomId, context);
		}
		const completed = makeEvent(state, context, QUEUE_EVENT.TICKET_COMPLETED, { ticketId: active.ticketId });
		const afterCompletion = applyEvent(state, completed);
		const next = nextInRoom(afterCompletion, roomId);
		return G.isNullable(next)
			? accept([completed])
			: accept([
					completed,
					makeEvent(afterCompletion, context, QUEUE_EVENT.TICKET_CALLED, { ticketId: next.ticketId, roomId }),
				]);
	});

export const decideOpenRoom = (
	state: TQueueState,
	roomId: string,
	doctorId: string | null,
	context: TDecisionContext,
): TDecision =>
	withRoom(
		state,
		roomId,
		(room: TRoomState): TDecision =>
			room.open
				? reject(ERROR_CODE.ROOM_ALREADY_OPEN)
				: accept([makeEvent(state, context, QUEUE_EVENT.ROOM_OPENED, { roomId, doctorId })]),
	);

export const decideCloseRoom = (state: TQueueState, roomId: string, context: TDecisionContext): TDecision =>
	withRoom(state, roomId, (room: TRoomState): TDecision => {
		if (!room.open) {
			return reject(ERROR_CODE.ROOM_NOT_OPEN);
		}
		return G.isNotNullable(room.activeTicketId)
			? reject(ERROR_CODE.ROOM_BUSY)
			: accept([makeEvent(state, context, QUEUE_EVENT.ROOM_CLOSED, { roomId })]);
	});

export const decideBookSlot = (
	state: TQueueState,
	roomId: string,
	slotAt: number,
	context: TDecisionContext,
): TDecision =>
	withRoom(
		state,
		roomId,
		(room: TRoomState): TDecision =>
			match(room)
				.when(
					(candidate: TRoomState): boolean => A.includes(candidate.bookedSlots, slotAt),
					(): TDecision => accept([]),
				)
				.when(
					(candidate: TRoomState): boolean => !isSlotFree(candidate, slotAt),
					(): TDecision => reject(ERROR_CODE.SLOT_UNAVAILABLE),
				)
				.otherwise(
					(): TDecision => accept([makeEvent(state, context, QUEUE_EVENT.SLOT_BOOKED, { roomId, slotAt })]),
				),
	);

export const decideReleaseSlot = (
	state: TQueueState,
	roomId: string,
	slotAt: number,
	context: TDecisionContext,
): TDecision =>
	withRoom(
		state,
		roomId,
		(room: TRoomState): TDecision =>
			A.includes(room.bookedSlots, slotAt)
				? accept([makeEvent(state, context, QUEUE_EVENT.SLOT_RELEASED, { roomId, slotAt })])
				: accept([]),
	);
