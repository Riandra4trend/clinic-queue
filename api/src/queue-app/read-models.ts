import { APPOINTMENT_STATUS, QUEUE_EVENT, type TAppointmentStatus } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TAppointmentRepo } from "../appointments/appointment-repo.ts";
import type { TQueueEvent, TQueueState, TTicket } from "../queue/queue-types.ts";
import type { TConsultationRepo } from "./consultation-repo.ts";

export type TReadModelWriter = {
	apply: (clinicId: string, after: TQueueState, events: readonly TQueueEvent[]) => void;
};

export type TReadModelDeps = {
	appointments: TAppointmentRepo;
	consultations: TConsultationRepo;
};

export const createReadModelWriter = (deps: TReadModelDeps): TReadModelWriter => {
	const setAppointment = (
		clinicId: string,
		ticket: TTicket | undefined,
		status: TAppointmentStatus,
		at: number,
	): void => {
		if (G.isNotNullable(ticket?.appointmentId)) {
			deps.appointments.setStatus(clinicId, ticket.appointmentId, status, at);
		}
	};
	const recordConsultation = (
		clinicId: string,
		after: TQueueState,
		ticket: TTicket | undefined,
		at: number,
	): void => {
		if (G.isNullable(ticket) || G.isNullable(ticket.calledAt) || G.isNullable(after.serviceDate)) {
			return;
		}
		deps.consultations.insert({
			ticketId: ticket.ticketId,
			clinicId,
			doctorId: after.rooms[ticket.roomId]?.doctorId ?? null,
			roomId: ticket.roomId,
			serviceDate: after.serviceDate,
			calledAt: ticket.calledAt,
			endedAt: at,
		});
	};
	const applyOne = (clinicId: string, after: TQueueState, event: TQueueEvent): void =>
		match(event)
			.with({ type: QUEUE_EVENT.TICKET_ISSUED }, (issued): void => {
				if (G.isNotNullable(issued.payload.appointmentId)) {
					deps.appointments.markCheckedIn(
						clinicId,
						issued.payload.appointmentId,
						issued.payload.ticketId,
						issued.at,
					);
				}
			})
			.with({ type: QUEUE_EVENT.TICKET_COMPLETED }, (completed): void => {
				const ticket = after.tickets[completed.payload.ticketId];
				recordConsultation(clinicId, after, ticket, completed.at);
				setAppointment(clinicId, ticket, APPOINTMENT_STATUS.COMPLETED, completed.at);
			})
			.with({ type: QUEUE_EVENT.TICKET_NO_SHOW }, (missed): void =>
				setAppointment(
					clinicId,
					after.tickets[missed.payload.ticketId],
					APPOINTMENT_STATUS.NO_SHOW,
					missed.at,
				),
			)
			.with({ type: QUEUE_EVENT.TICKET_CANCELLED }, (cancelled): void =>
				setAppointment(
					clinicId,
					after.tickets[cancelled.payload.ticketId],
					APPOINTMENT_STATUS.CANCELLED,
					cancelled.at,
				),
			)
			.with({ type: QUEUE_EVENT.DAY_CLOSED }, (closed): void => {
				if (G.isNotNullable(after.serviceDate)) {
					deps.appointments.markUnarrivedNoShow(clinicId, after.serviceDate, closed.at);
				}
			})
			.otherwise((): void => undefined);
	return {
		apply: (clinicId: string, after: TQueueState, events: readonly TQueueEvent[]): void =>
			A.forEach(events, (event: TQueueEvent): void => applyOne(clinicId, after, event)),
	};
};
