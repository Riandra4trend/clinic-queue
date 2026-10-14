import { MS_PER_MINUTE, TICKET_KIND } from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { ticketsOf } from "../../src/queue/ordering.ts";
import { QUEUE_COMMAND, type TQueueCommand } from "../../src/queue/queue-commands.ts";
import type { TQueueState, TRoomPlan, TTicket } from "../../src/queue/queue-types.ts";
import { SLOT_MINUTES } from "./queue-harness.ts";
import { PROPERTY_ROOMS, STEP, type TStep } from "./queue-steps.ts";

export { isAdvance, PROPERTY_ROOMS, stepArbitrary, type TStep } from "./queue-steps.ts";

const roomAt = (index: number): TRoomPlan => PROPERTY_ROOMS[index % A.length(PROPERTY_ROOMS)] as TRoomPlan;

const pickTicket = (state: TQueueState, index: number, preferActive = false): string => {
	const active = preferActive ? state.rooms[roomAt(index).roomId]?.activeTicketId : null;
	if (G.isNotNullable(active)) {
		return active;
	}
	const tickets = ticketsOf(state);
	const chosen = A.get(tickets, index % Math.max(1, A.length(tickets)));
	return G.isNullable(chosen) ? "ticket_missing" : chosen.ticketId;
};

const gridSlot = (plan: TRoomPlan, index: number): number =>
	(plan.sessions[0]?.startAt ?? 0) + index * SLOT_MINUTES * MS_PER_MINUTE;

const bookedSlotOf = (state: TQueueState, plan: TRoomPlan, index: number): number | null => {
	const booked = state.rooms[plan.roomId]?.bookedSlots ?? [];
	return A.isEmpty(booked) ? null : (A.get(booked, index % A.length(booked)) ?? null);
};

const referenced = (state: TQueueState, slotAt: number): boolean =>
	A.some(D.values(state.tickets), (ticket: TTicket): boolean => ticket.scheduledAt === slotAt);

const appointmentCommand = (
	state: TQueueState,
	plan: TRoomPlan,
	index: number,
	serial: number,
): TQueueCommand | null => {
	const scheduledAt = bookedSlotOf(state, plan, index);
	return G.isNullable(scheduledAt)
		? null
		: {
				type: QUEUE_COMMAND.CHECK_IN,
				ticketId: `t${serial}`,
				roomId: plan.roomId,
				kind: TICKET_KIND.APPOINTMENT,
				appointmentId: `a${serial}`,
				scheduledAt,
				patientRef: `p${serial}`,
				initials: "C. D.",
			};
};

const releaseCommand = (state: TQueueState, plan: TRoomPlan, index: number): TQueueCommand | null => {
	const slotAt = bookedSlotOf(state, plan, index);
	return G.isNullable(slotAt) || referenced(state, slotAt)
		? null
		: { type: QUEUE_COMMAND.RELEASE_SLOT, roomId: plan.roomId, slotAt };
};

export const toCommand = (step: TStep, state: TQueueState, serial: number): TQueueCommand | null =>
	match(step)
		.with({ kind: STEP.ADVANCE }, (): null => null)
		.with(
			{ kind: STEP.WALK_IN },
			(walk): TQueueCommand => ({
				type: QUEUE_COMMAND.CHECK_IN,
				ticketId: `t${serial}`,
				roomId: roomAt(walk.room).roomId,
				kind: TICKET_KIND.WALK_IN,
				appointmentId: null,
				scheduledAt: null,
				patientRef: `p${serial}`,
				initials: "A. B.",
			}),
		)
		.with({ kind: STEP.APPOINTMENT }, (booking): TQueueCommand | null =>
			appointmentCommand(state, roomAt(booking.room), booking.slot, serial),
		)
		.with({ kind: STEP.BOOK }, (booking): TQueueCommand => {
			const plan = roomAt(booking.room);
			return { type: QUEUE_COMMAND.BOOK_SLOT, roomId: plan.roomId, slotAt: gridSlot(plan, booking.slot) };
		})
		.with({ kind: STEP.RELEASE }, (release): TQueueCommand | null =>
			releaseCommand(state, roomAt(release.room), release.slot),
		)
		.with(
			{ kind: STEP.OPEN },
			(open): TQueueCommand => ({
				type: QUEUE_COMMAND.OPEN_ROOM,
				roomId: roomAt(open.room).roomId,
				doctorId: null,
			}),
		)
		.with(
			{ kind: STEP.CLOSE_ROOM },
			(close): TQueueCommand => ({
				type: QUEUE_COMMAND.CLOSE_ROOM,
				roomId: roomAt(close.room).roomId,
			}),
		)
		.with(
			{ kind: STEP.CALL_NEXT },
			(call): TQueueCommand => ({
				type: QUEUE_COMMAND.CALL_NEXT,
				roomId: roomAt(call.room).roomId,
			}),
		)
		.with(
			{ kind: STEP.COMPLETE_AND_CALL_NEXT },
			(call): TQueueCommand => ({
				type: QUEUE_COMMAND.COMPLETE_AND_CALL_NEXT,
				roomId: roomAt(call.room).roomId,
			}),
		)
		.with(
			{ kind: STEP.TICKET },
			(action): TQueueCommand => ({
				type: action.action,
				ticketId: pickTicket(state, action.pick, action.active),
			}),
		)
		.with(
			{ kind: STEP.CANCEL },
			(cancel): TQueueCommand => ({
				type: QUEUE_COMMAND.CANCEL,
				ticketId: pickTicket(state, cancel.pick),
				reason: "Pasien pulang",
			}),
		)
		.with(
			{ kind: STEP.TRANSFER },
			(transfer): TQueueCommand => ({
				type: QUEUE_COMMAND.TRANSFER,
				ticketId: pickTicket(state, transfer.pick),
				toRoomId: roomAt(transfer.room).roomId,
				reason: "Dialihkan",
			}),
		)
		.with(
			{ kind: STEP.FLAG },
			(flag): TQueueCommand => ({
				type: QUEUE_COMMAND.FLAG,
				ticketId: pickTicket(state, flag.pick),
				flag: flag.flag,
				reason: "Prioritas layanan",
			}),
		)
		.exhaustive();
