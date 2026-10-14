import {
	QUEUE_EVENT,
	type TOrderBasis,
	type TPriorityFlag,
	type TQueueEventView,
	type TReplayView,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TStaffRecord, TStaffRepo } from "../catalog/staff-repo.ts";
import type { TQueueEvent, TQueueState } from "../queue/queue-types.ts";
import { replay, replayUntil } from "../queue/reducer.ts";
import type { TQueueReader } from "./queue-reader.ts";
import type { TQueueStore } from "./queue-store.ts";

export type TReplayService = {
	at: (clinic: TClinic, serviceDate: string, seq: number | null) => TReplayView;
};

export type TReplayDeps = {
	store: TQueueStore;
	reader: TQueueReader;
	staff: TStaffRepo;
};

type TEventFacts = {
	ticketId: string | null;
	roomId: string | null;
	basis: TOrderBasis | null;
	flag: TPriorityFlag | null;
	reason: string | null;
};

const NO_DETAIL = { basis: null, flag: null, reason: null } as const;

const factsOf = (event: TQueueEvent): TEventFacts =>
	match(event)
		.with(
			{ type: QUEUE_EVENT.TICKET_ISSUED },
			(issued): TEventFacts => ({
				ticketId: issued.payload.ticketId,
				roomId: issued.payload.roomId,
				...NO_DETAIL,
				basis: issued.payload.orderBasis,
			}),
		)
		.with(
			{ type: QUEUE_EVENT.PRIORITY_FLAGGED },
			(flagged): TEventFacts => ({
				ticketId: flagged.payload.ticketId,
				roomId: null,
				basis: null,
				flag: flagged.payload.flag,
				reason: flagged.payload.reason,
			}),
		)
		.with(
			{ type: QUEUE_EVENT.TICKET_TRANSFERRED },
			(moved): TEventFacts => ({
				ticketId: moved.payload.ticketId,
				roomId: moved.payload.toRoomId,
				...NO_DETAIL,
				reason: moved.payload.reason,
			}),
		)
		.with(
			{ type: QUEUE_EVENT.TICKET_CANCELLED },
			(cancelled): TEventFacts => ({
				ticketId: cancelled.payload.ticketId,
				roomId: null,
				...NO_DETAIL,
				reason: cancelled.payload.reason,
			}),
		)
		.with(
			{ type: QUEUE_EVENT.TICKET_CALLED },
			(called): TEventFacts => ({
				ticketId: called.payload.ticketId,
				roomId: called.payload.roomId,
				...NO_DETAIL,
			}),
		)
		.with(
			{ type: QUEUE_EVENT.TICKET_RECALLED },
			{ type: QUEUE_EVENT.TICKET_SKIPPED },
			{ type: QUEUE_EVENT.SERVICE_STARTED },
			{ type: QUEUE_EVENT.TICKET_COMPLETED },
			{ type: QUEUE_EVENT.TICKET_NO_SHOW },
			(ticketEvent): TEventFacts => ({ ticketId: ticketEvent.payload.ticketId, roomId: null, ...NO_DETAIL }),
		)
		.with(
			{ type: QUEUE_EVENT.ROOM_OPENED },
			{ type: QUEUE_EVENT.ROOM_CLOSED },
			{ type: QUEUE_EVENT.SLOT_BOOKED },
			{ type: QUEUE_EVENT.SLOT_RELEASED },
			(roomEvent): TEventFacts => ({ ticketId: null, roomId: roomEvent.payload.roomId, ...NO_DETAIL }),
		)
		.with(
			{ type: QUEUE_EVENT.DAY_OPENED },
			{ type: QUEUE_EVENT.DAY_CLOSED },
			(): TEventFacts => ({
				ticketId: null,
				roomId: null,
				...NO_DETAIL,
			}),
		)
		.exhaustive();

const toEventView = (
	event: TQueueEvent,
	finalState: TQueueState,
	staff: Readonly<Record<string, TStaffRecord>>,
): TQueueEventView => {
	const facts = factsOf(event);
	const ticket = G.isNullable(facts.ticketId) ? undefined : finalState.tickets[facts.ticketId];
	const roomId = facts.roomId ?? ticket?.roomId ?? null;
	return {
		seq: event.seq,
		at: event.at,
		type: event.type,
		actorType: event.actor.type,
		actorName: G.isNullable(event.actor.id) ? null : (staff[event.actor.id]?.displayName ?? null),
		ticketNumber: ticket?.number ?? null,
		roomName: G.isNullable(roomId) ? null : (finalState.rooms[roomId]?.roomName ?? null),
		basis: facts.basis,
		flag: facts.flag,
		reason: facts.reason,
	};
};

export const createReplayService = (deps: TReplayDeps): TReplayService => ({
	at: (clinic: TClinic, serviceDate: string, seq: number | null): TReplayView => {
		const log = deps.store.history(clinic.id, serviceDate);
		const finalState = replay(log);
		const maxSeq = A.last(log)?.seq ?? 0;
		const target = Math.max(0, Math.min(seq ?? maxSeq, maxSeq));
		const staff = deps.staff.names(clinic.id);
		return {
			seq: target,
			maxSeq,
			events: A.map(log, (event: TQueueEvent): TQueueEventView => toEventView(event, finalState, staff)),
			queue: deps.reader.staff(clinic, replayUntil(log, target)),
		};
	},
});
