import {
	APPOINTMENT_STATUS,
	AUDIT_ACTION,
	AUDIT_DETAIL,
	ERROR_CODE,
	type TCheckInResult,
	type TErrorCode,
	type TFlagRequest,
	TICKET_KIND,
} from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { AUDIT_TARGET } from "../audit/audit-log.ts";
import type { TStatusLinks } from "../auth/status-links.ts";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TClock } from "../platform/clock.ts";
import type { TDb } from "../platform/db/database.ts";
import { appError } from "../platform/errors.ts";
import { ID_PREFIX, type TIdSource } from "../platform/ids.ts";
import { positionOf } from "../queue/ordering.ts";
import { QUEUE_COMMAND } from "../queue/queue-commands.ts";
import type { TActor, TQueueState } from "../queue/queue-types.ts";
import type { TQueueService } from "../queue-app/queue-service.ts";
import type { TAppointment, TAppointmentRepo } from "./appointment-repo.ts";
import { initialsOf, type TPatient, type TPatientRepo } from "./patient-repo.ts";

export type TCheckInActor = {
	clinic: TClinic;
	actor: TActor;
	requestId: string | null;
};

export type TWalkInPatient = {
	fullName: string;
	phone: string | null;
	birthYear: number | null;
	whatsappConsent: boolean;
};

export type TWalkInRequest = TCheckInActor & {
	roomId: string;
	patient: TWalkInPatient;
	priority: TFlagRequest | null;
};

export type TCheckInService = {
	appointment: (request: TCheckInActor, appointment: TAppointment) => TCheckInResult;
	walkIn: (request: TWalkInRequest) => TCheckInResult;
};

export type TCheckInDeps = {
	db: TDb;
	clock: TClock;
	ids: TIdSource;
	patients: TPatientRepo;
	appointments: TAppointmentRepo;
	queue: TQueueService;
	links: TStatusLinks;
};

const appointmentProblem = (appointment: TAppointment, today: string): TErrorCode | null =>
	match(appointment)
		.when(
			(candidate: TAppointment): boolean => candidate.serviceDate !== today,
			(): TErrorCode => ERROR_CODE.APPOINTMENT_NOT_TODAY,
		)
		.with({ status: APPOINTMENT_STATUS.CHECKED_IN }, (): TErrorCode => ERROR_CODE.ALREADY_CHECKED_IN)
		.with({ status: APPOINTMENT_STATUS.BOOKED }, (): null => null)
		.otherwise((): TErrorCode => ERROR_CODE.APPOINTMENT_NOT_ACTIVE);

export const createCheckInService = (deps: TCheckInDeps): TCheckInService => {
	const result = (clinic: TClinic, state: TQueueState, ticketId: string): TCheckInResult => {
		const ticket = state.tickets[ticketId];
		if (G.isNullable(ticket) || G.isNullable(state.serviceDate)) {
			throw appError(ERROR_CODE.TICKET_NOT_FOUND);
		}
		const link = deps.links.issue(clinic, {
			serviceDate: state.serviceDate,
			ticketId,
			appointmentId: ticket.appointmentId,
		});
		return {
			ticketId,
			ticketNumber: ticket.number,
			roomName: state.rooms[ticket.roomId]?.roomName ?? ticket.roomId,
			statusToken: link.token,
			position: positionOf(state, ticket),
		};
	};
	return {
		appointment: (request: TCheckInActor, appointment: TAppointment): TCheckInResult => {
			const problem = appointmentProblem(appointment, deps.queue.today(request.clinic));
			if (problem !== null) {
				throw appError(problem);
			}
			const patient = deps.patients.findById(request.clinic.id, appointment.patientId);
			const ticketId = deps.ids(ID_PREFIX.TICKET);
			const executed = deps.queue.execute({
				clinic: request.clinic,
				command: {
					type: QUEUE_COMMAND.CHECK_IN,
					ticketId,
					roomId: appointment.roomId,
					kind: TICKET_KIND.APPOINTMENT,
					appointmentId: appointment.id,
					scheduledAt: appointment.slotAt,
					patientRef: appointment.patientId,
					initials: initialsOf(patient?.fullName ?? ""),
				},
				actor: request.actor,
				requestId: request.requestId,
				audit: {
					action: AUDIT_ACTION.CHECK_IN_APPOINTMENT,
					targetType: AUDIT_TARGET.APPOINTMENT,
					targetId: appointment.id,
					details: { [AUDIT_DETAIL.BOOKING_CODE]: appointment.bookingCode },
				},
			});
			return result(request.clinic, executed.state, ticketId);
		},
		walkIn: (request: TWalkInRequest): TCheckInResult => {
			const patient: TPatient = {
				id: deps.ids(ID_PREFIX.PATIENT),
				clinicId: request.clinic.id,
				fullName: request.patient.fullName,
				phone: request.patient.phone,
				birthYear: request.patient.birthYear,
				whatsappConsent: request.patient.whatsappConsent && G.isNotNullable(request.patient.phone),
			};
			const ticketId = deps.ids(ID_PREFIX.TICKET);
			const checkedIn = deps.db.transaction((): TQueueState => {
				deps.patients.insert(patient, deps.clock());
				return deps.queue.execute({
					clinic: request.clinic,
					command: {
						type: QUEUE_COMMAND.CHECK_IN,
						ticketId,
						roomId: request.roomId,
						kind: TICKET_KIND.WALK_IN,
						appointmentId: null,
						scheduledAt: null,
						patientRef: patient.id,
						initials: initialsOf(patient.fullName),
					},
					actor: request.actor,
					requestId: request.requestId,
					audit: {
						action: AUDIT_ACTION.CHECK_IN_WALK_IN,
						targetType: AUDIT_TARGET.TICKET,
						targetId: ticketId,
						details: {},
					},
				}).state;
			});
			const finalState = G.isNullable(request.priority)
				? checkedIn
				: deps.queue.execute({
						clinic: request.clinic,
						command: {
							type: QUEUE_COMMAND.FLAG,
							ticketId,
							flag: request.priority.flag,
							reason: request.priority.reason,
						},
						actor: request.actor,
						requestId: request.requestId,
						audit: {
							action: AUDIT_ACTION.QUEUE_ACTION,
							targetType: AUDIT_TARGET.TICKET,
							targetId: ticketId,
							details: {
								[AUDIT_DETAIL.COMMAND]: QUEUE_COMMAND.FLAG,
								[AUDIT_DETAIL.FLAG]: request.priority.flag,
							},
						},
					}).state;
			return result(request.clinic, finalState, ticketId);
		},
	};
};
