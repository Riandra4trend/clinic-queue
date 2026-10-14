import {
	APPOINTMENT_STATUS,
	ORDER_BASIS,
	PATIENT_PHASE,
	type TAppointmentStatus,
	TICKET_STATUS,
	type TPatientPhase,
	type TPatientStatusView,
} from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";
import { positionOf } from "../queue/ordering.ts";
import type { TQueueState, TTicket } from "../queue/queue-types.ts";
import { computeRoomWaits, doctorNameOf, roomPhase, type TProjectionContext } from "./projection-context.ts";

export type TPatientAppointmentInfo = {
	bookingCode: string;
	status: TAppointmentStatus;
	serviceDate: string;
	scheduledAt: number;
	roomName: string;
	doctorName: string;
};

export type TPatientViewInput = {
	ticketId: string | null;
	appointment: TPatientAppointmentInfo | null;
	expiresAt: number;
};

export const patientPhase = (ticket: TTicket): TPatientPhase =>
	match(ticket.status)
		.with(
			TICKET_STATUS.WAITING,
			(): TPatientPhase =>
				ticket.orderBasis === ORDER_BASIS.REQUEUED ? PATIENT_PHASE.MISSED : PATIENT_PHASE.WAITING,
		)
		.with(TICKET_STATUS.CALLED, (): TPatientPhase => PATIENT_PHASE.CALLED)
		.with(TICKET_STATUS.IN_SERVICE, (): TPatientPhase => PATIENT_PHASE.IN_SERVICE)
		.with(TICKET_STATUS.DONE, (): TPatientPhase => PATIENT_PHASE.DONE)
		.with(TICKET_STATUS.CANCELLED, (): TPatientPhase => PATIENT_PHASE.CANCELLED)
		.with(P.union(TICKET_STATUS.NO_SHOW, TICKET_STATUS.UNSERVED), (): TPatientPhase => PATIENT_PHASE.CLOSED)
		.exhaustive();

const appointmentPhase = (status: TAppointmentStatus): TPatientPhase =>
	match(status)
		.with(APPOINTMENT_STATUS.BOOKED, (): TPatientPhase => PATIENT_PHASE.BOOKED)
		.with(APPOINTMENT_STATUS.CHECKED_IN, (): TPatientPhase => PATIENT_PHASE.WAITING)
		.with(APPOINTMENT_STATUS.COMPLETED, (): TPatientPhase => PATIENT_PHASE.DONE)
		.with(APPOINTMENT_STATUS.CANCELLED, (): TPatientPhase => PATIENT_PHASE.CANCELLED)
		.with(APPOINTMENT_STATUS.NO_SHOW, (): TPatientPhase => PATIENT_PHASE.CLOSED)
		.exhaustive();

const bookedView = (
	context: TProjectionContext,
	state: TQueueState,
	input: TPatientViewInput,
	appointment: TPatientAppointmentInfo,
): TPatientStatusView => ({
	clinicName: context.clinicName,
	serviceDate: appointment.serviceDate,
	phase: appointmentPhase(appointment.status),
	ticketNumber: null,
	roomName: appointment.roomName,
	doctorName: appointment.doctorName,
	roomPhase: null,
	position: null,
	aheadCount: null,
	wait: null,
	scheduledAt: appointment.scheduledAt,
	bookingCode: appointment.bookingCode,
	calledAt: null,
	now: context.now,
	seq: state.seq,
	expiresAt: input.expiresAt,
});

const ticketView = (
	context: TProjectionContext,
	state: TQueueState,
	input: TPatientViewInput,
	ticket: TTicket,
): TPatientStatusView => {
	const room = state.rooms[ticket.roomId];
	const position = positionOf(state, ticket);
	const waits = G.isNullable(room) || G.isNullable(position) ? {} : computeRoomWaits(state, room, context);
	return {
		clinicName: context.clinicName,
		serviceDate: state.serviceDate ?? "",
		phase: patientPhase(ticket),
		ticketNumber: ticket.number,
		roomName: room?.roomName ?? null,
		doctorName: G.isNullable(room) ? null : doctorNameOf(context, room),
		roomPhase: G.isNullable(room) ? null : roomPhase(room),
		position,
		aheadCount: G.isNullable(position) ? null : position - 1,
		wait: waits[ticket.ticketId] ?? null,
		scheduledAt: ticket.scheduledAt,
		bookingCode: input.appointment?.bookingCode ?? null,
		calledAt: ticket.calledAt,
		now: context.now,
		seq: state.seq,
		expiresAt: input.expiresAt,
	};
};

export const toPatientStatusView = (
	state: TQueueState,
	context: TProjectionContext,
	input: TPatientViewInput,
): TPatientStatusView | null => {
	const ticket = G.isNullable(input.ticketId) ? undefined : state.tickets[input.ticketId];
	if (G.isNotNullable(ticket)) {
		return ticketView(context, state, input, ticket);
	}
	return G.isNullable(input.appointment) ? null : bookedView(context, state, input, input.appointment);
};
