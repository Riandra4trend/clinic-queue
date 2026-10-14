import { QUEUE_EVENT, TICKET_STATUS } from "@clinic-queue/contracts";
import { A, D } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { DEFAULT_POLICY, isTerminal } from "./ordering.ts";
import type {
	TEventByType,
	TQueueEvent,
	TQueueState,
	TRoomPlan,
	TRoomState,
	TTicket,
} from "./queue-types.ts";
import { updateRoom, withHistory } from "./reducer-helpers.ts";
import {
	finishTicket,
	onServiceStarted,
	onTicketSkipped,
	onTicketTransferred,
} from "./reducer-ticket-moves.ts";
import { onPriorityFlagged, onTicketCalled, onTicketIssued, onTicketRecalled } from "./reducer-tickets.ts";

export const emptyQueueState = (): TQueueState => ({
	serviceDate: null,
	seq: 0,
	lastAt: 0,
	policy: DEFAULT_POLICY,
	closed: false,
	rooms: {},
	tickets: {},
	counters: {},
	calls: [],
});

const roomFromPlan = (plan: TRoomPlan): TRoomState => ({
	roomId: plan.roomId,
	roomName: plan.roomName,
	ticketPrefix: plan.ticketPrefix,
	doctorId: plan.doctorId,
	open: false,
	openedAt: null,
	sessions: plan.sessions,
	bookedSlots: A.uniq(plan.bookedSlots),
	walkInSlots: [],
	lastWalkInKey: null,
	activeTicketId: null,
});

const onDayOpened = (state: TQueueState, event: TEventByType<typeof QUEUE_EVENT.DAY_OPENED>): TQueueState =>
	state.serviceDate === null
		? {
				...state,
				serviceDate: event.payload.serviceDate,
				policy: event.payload.policy,
				rooms: D.fromPairs(
					A.map(event.payload.rooms, (plan: TRoomPlan): readonly [string, TRoomState] => [
						plan.roomId,
						roomFromPlan(plan),
					]),
				),
			}
		: state;

const onDayClosed = (
	state: TQueueState,
	event: TEventByType<typeof QUEUE_EVENT.DAY_CLOSED>,
): TQueueState => ({
	...state,
	closed: true,
	rooms: D.map(
		state.rooms,
		(room: TRoomState): TRoomState => ({ ...room, open: false, activeTicketId: null }),
	),
	tickets: D.map(
		state.tickets,
		(ticket: TTicket): TTicket =>
			isTerminal(ticket.status)
				? ticket
				: withHistory({ ...ticket, status: TICKET_STATUS.UNSERVED, endedAt: event.at }, event),
	),
});

const applyUnsequenced = (state: TQueueState, event: TQueueEvent): TQueueState =>
	match(event)
		.with({ type: QUEUE_EVENT.DAY_OPENED }, (opened): TQueueState => onDayOpened(state, opened))
		.with(
			{ type: QUEUE_EVENT.SLOT_BOOKED },
			(booked): TQueueState =>
				updateRoom(
					state,
					booked.payload.roomId,
					(room: TRoomState): TRoomState => ({
						...room,
						bookedSlots: A.uniq(A.append(room.bookedSlots, booked.payload.slotAt)),
					}),
				),
		)
		.with(
			{ type: QUEUE_EVENT.SLOT_RELEASED },
			(released): TQueueState =>
				updateRoom(
					state,
					released.payload.roomId,
					(room: TRoomState): TRoomState => ({
						...room,
						bookedSlots: A.reject(
							room.bookedSlots,
							(slotAt: number): boolean => slotAt === released.payload.slotAt,
						),
					}),
				),
		)
		.with(
			{ type: QUEUE_EVENT.ROOM_OPENED },
			(opened): TQueueState =>
				updateRoom(
					state,
					opened.payload.roomId,
					(room: TRoomState): TRoomState => ({
						...room,
						open: true,
						openedAt: opened.at,
						doctorId: opened.payload.doctorId ?? room.doctorId,
					}),
				),
		)
		.with(
			{ type: QUEUE_EVENT.ROOM_CLOSED },
			(closed): TQueueState =>
				updateRoom(
					state,
					closed.payload.roomId,
					(room: TRoomState): TRoomState => ({ ...room, open: false }),
				),
		)
		.with({ type: QUEUE_EVENT.TICKET_ISSUED }, (issued): TQueueState => onTicketIssued(state, issued))
		.with({ type: QUEUE_EVENT.PRIORITY_FLAGGED }, (flagged): TQueueState => onPriorityFlagged(state, flagged))
		.with({ type: QUEUE_EVENT.TICKET_CALLED }, (called): TQueueState => onTicketCalled(state, called))
		.with({ type: QUEUE_EVENT.TICKET_RECALLED }, (recalled): TQueueState => onTicketRecalled(state, recalled))
		.with({ type: QUEUE_EVENT.TICKET_SKIPPED }, (skipped): TQueueState => onTicketSkipped(state, skipped))
		.with({ type: QUEUE_EVENT.SERVICE_STARTED }, (started): TQueueState => onServiceStarted(state, started))
		.with({ type: QUEUE_EVENT.TICKET_TRANSFERRED }, (moved): TQueueState => onTicketTransferred(state, moved))
		.with(
			{ type: QUEUE_EVENT.TICKET_COMPLETED },
			(done): TQueueState => finishTicket(state, done, TICKET_STATUS.DONE),
		)
		.with(
			{ type: QUEUE_EVENT.TICKET_NO_SHOW },
			(missed): TQueueState => finishTicket(state, missed, TICKET_STATUS.NO_SHOW),
		)
		.with(
			{ type: QUEUE_EVENT.TICKET_CANCELLED },
			(cancelled): TQueueState => finishTicket(state, cancelled, TICKET_STATUS.CANCELLED),
		)
		.with({ type: QUEUE_EVENT.DAY_CLOSED }, (closed): TQueueState => onDayClosed(state, closed))
		.exhaustive();

export const applyEvent = (state: TQueueState, event: TQueueEvent): TQueueState =>
	event.seq <= state.seq ? state : { ...applyUnsequenced(state, event), seq: event.seq, lastAt: event.at };

export const replay = (events: readonly TQueueEvent[]): TQueueState =>
	A.reduce(events, emptyQueueState(), applyEvent);

export const replayUntil = (events: readonly TQueueEvent[], seq: number): TQueueState =>
	replay(A.filter(events, (event: TQueueEvent): boolean => event.seq <= seq));
