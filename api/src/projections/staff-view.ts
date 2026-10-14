import {
	type TFlagView,
	TICKET_STATUS,
	type TQueueCounts,
	type TStaffQueueView,
	type TStaffRoomView,
	type TStaffTicketView,
	type TTicketStatus,
	type TWaitRange,
	WAIT_BASIS,
} from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import { activeTicketOf, isTerminal, waitingInRoom } from "../queue/ordering.ts";
import type { TQueueState, TRoomState, TTicket } from "../queue/queue-types.ts";
import { summarize } from "../waiting/duration-model.ts";
import {
	computeRoomWaits,
	doctorNameOf,
	roomPhase,
	roomsOf,
	type TProjectionContext,
} from "./projection-context.ts";

export const FINISHED_SHOWN = 12;

export type TPatientDirectoryEntry = {
	fullName: string;
	phoneMasked: string | null;
};

export type TStaffContext = TProjectionContext & {
	patients: Readonly<Record<string, TPatientDirectoryEntry>>;
};

export const toStaffTicket = (
	ticket: TTicket,
	context: TStaffContext,
	position: number | null,
	wait: TWaitRange | null,
): TStaffTicketView => ({
	ticketId: ticket.ticketId,
	number: ticket.number,
	roomId: ticket.roomId,
	status: ticket.status,
	kind: ticket.kind,
	patientName: context.patients[ticket.patientRef]?.fullName ?? ticket.initials,
	initials: ticket.initials,
	phoneMasked: context.patients[ticket.patientRef]?.phoneMasked ?? null,
	appointmentId: ticket.appointmentId,
	scheduledAt: ticket.scheduledAt,
	issuedAt: ticket.issuedAt,
	orderBasis: ticket.orderBasis,
	slotKey: ticket.slotKey,
	sortKey: ticket.sortKey,
	flags: A.map(
		ticket.flags,
		(flag): TFlagView => ({
			flag: flag.flag,
			reason: flag.reason,
			offsetMinutes: flag.offsetMinutes,
			at: flag.at,
		}),
	),
	recalls: ticket.recalls,
	skips: ticket.skips,
	calledAt: ticket.calledAt,
	startedAt: ticket.startedAt,
	endedAt: ticket.endedAt,
	position,
	wait,
});

const staffRoom = (state: TQueueState, room: TRoomState, context: TStaffContext): TStaffRoomView => {
	const waits = computeRoomWaits(state, room, context);
	const active = activeTicketOf(state, room.roomId);
	const samples = context.durations[room.roomId];
	const served = A.filter(
		D.values(state.tickets),
		(ticket: TTicket): boolean => ticket.roomId === room.roomId && ticket.status === TICKET_STATUS.DONE,
	);
	return {
		roomId: room.roomId,
		roomName: room.roomName,
		ticketPrefix: room.ticketPrefix,
		doctorId: room.doctorId,
		doctorName: doctorNameOf(context, room),
		phase: roomPhase(room),
		openedAt: room.openedAt,
		active: G.isNullable(active) ? null : toStaffTicket(active, context, null, null),
		waiting: A.mapWithIndex(
			waitingInRoom(state, room.roomId),
			(index: number, ticket: TTicket): TStaffTicketView =>
				toStaffTicket(ticket, context, index + 1, waits[ticket.ticketId] ?? null),
		),
		servedCount: A.length(served),
		durationModel: G.isNullable(samples)
			? { p50Minutes: 0, p90Minutes: 0, sampleSize: 0, basis: WAIT_BASIS.SCHEDULE }
			: summarize(samples),
	};
};

const countStatus = (tickets: readonly TTicket[], statuses: readonly TTicketStatus[]): number =>
	A.length(A.filter(tickets, (ticket: TTicket): boolean => A.includes(statuses, ticket.status)));

export const queueCounts = (state: TQueueState): TQueueCounts => {
	const tickets = D.values(state.tickets);
	return {
		waiting: countStatus(tickets, [TICKET_STATUS.WAITING]),
		active: countStatus(tickets, [TICKET_STATUS.CALLED, TICKET_STATUS.IN_SERVICE]),
		done: countStatus(tickets, [TICKET_STATUS.DONE]),
		noShow: countStatus(tickets, [TICKET_STATUS.NO_SHOW]),
		cancelled: countStatus(tickets, [TICKET_STATUS.CANCELLED, TICKET_STATUS.UNSERVED]),
	};
};

export const toStaffQueueView = (state: TQueueState, context: TStaffContext): TStaffQueueView => {
	const finished = A.sort(
		A.filter(D.values(state.tickets), (ticket: TTicket): boolean => isTerminal(ticket.status)),
		(left: TTicket, right: TTicket): number => (right.endedAt ?? 0) - (left.endedAt ?? 0),
	);
	return {
		clinicId: context.clinicId,
		serviceDate: state.serviceDate ?? "",
		now: context.now,
		seq: state.seq,
		closed: state.closed,
		rooms: A.map(roomsOf(state), (room: TRoomState): TStaffRoomView => staffRoom(state, room, context)),
		finished: A.map(
			A.take(finished, FINISHED_SHOWN),
			(ticket: TTicket): TStaffTicketView => toStaffTicket(ticket, context, null, null),
		),
		counts: queueCounts(state),
	};
};
