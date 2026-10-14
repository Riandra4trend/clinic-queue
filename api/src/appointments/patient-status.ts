import {
	ACTOR_TYPE,
	APPOINTMENT_STATUS,
	AUDIT_ACTION,
	AUDIT_DETAIL,
	ERROR_CODE,
	type TPatientStatusView,
} from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import { AUDIT_TARGET, type TAuditLog } from "../audit/audit-log.ts";
import type { TStatusClaims, TTokenService } from "../auth/tokens.ts";
import type { TClinic, TClinicRepo } from "../catalog/clinic-repo.ts";
import type { TDoctorRepo } from "../catalog/doctor-repo.ts";
import type { TRoomRepo } from "../catalog/room-repo.ts";
import type { TClock } from "../platform/clock.ts";
import type { TDb } from "../platform/db/database.ts";
import { appError } from "../platform/errors.ts";
import type { TPatientAppointmentInfo } from "../projections/patient-view.ts";
import { QUEUE_COMMAND } from "../queue/queue-commands.ts";
import type { TActor, TQueueState } from "../queue/queue-types.ts";
import type { TQueueReader } from "../queue-app/queue-reader.ts";
import type { TQueueService } from "../queue-app/queue-service.ts";
import type { TQueueStore } from "../queue-app/queue-store.ts";
import type { TAppointment, TAppointmentRepo } from "./appointment-repo.ts";

export type TResolvedStatus = {
	clinic: TClinic;
	claims: TStatusClaims;
	expiresAt: number;
};

export type TPatientStatus = {
	resolve: (token: string) => TResolvedStatus;
	view: (resolved: TResolvedStatus) => TPatientStatusView;
	viewOfState: (resolved: TResolvedStatus, state: TQueueState) => TPatientStatusView;
	recordView: (resolved: TResolvedStatus, requestId: string | null) => void;
	cancel: (token: string, requestId: string | null) => TPatientStatusView;
};

const PATIENT_ACTOR: TActor = { type: ACTOR_TYPE.PATIENT, id: null };

export type TPatientStatusDeps = {
	db: TDb;
	clock: TClock;
	tokens: TTokenService;
	clinics: TClinicRepo;
	doctors: TDoctorRepo;
	rooms: TRoomRepo;
	appointments: TAppointmentRepo;
	store: TQueueStore;
	queue: TQueueService;
	reader: TQueueReader;
	audit: TAuditLog;
};

export const createPatientStatus = (deps: TPatientStatusDeps): TPatientStatus => {
	const appointmentOf = (resolved: TResolvedStatus): TAppointment | null =>
		G.isNullable(resolved.claims.a)
			? null
			: deps.appointments.findById(resolved.clinic.id, resolved.claims.a);
	const appointmentInfo = (clinic: TClinic, appointment: TAppointment): TPatientAppointmentInfo => ({
		bookingCode: appointment.bookingCode,
		status: appointment.status,
		serviceDate: appointment.serviceDate,
		scheduledAt: appointment.slotAt,
		roomName: deps.rooms.findById(clinic.id, appointment.roomId)?.name ?? appointment.roomId,
		doctorName: deps.doctors.findById(clinic.id, appointment.doctorId)?.name ?? appointment.doctorId,
	});
	const viewOfState = (resolved: TResolvedStatus, state: TQueueState): TPatientStatusView => {
		const appointment = appointmentOf(resolved);
		const view = deps.reader.patient(resolved.clinic, state, {
			ticketId: resolved.claims.t ?? appointment?.ticketId ?? null,
			appointment: G.isNullable(appointment) ? null : appointmentInfo(resolved.clinic, appointment),
			expiresAt: resolved.expiresAt,
		});
		if (G.isNullable(view)) {
			throw appError(ERROR_CODE.APPOINTMENT_NOT_FOUND);
		}
		return view;
	};
	const resolve = (token: string): TResolvedStatus => {
		const verified = deps.tokens.verifyStatus(token);
		if (!verified.ok) {
			throw appError(verified.code);
		}
		const clinic = deps.clinics.findById(verified.claims.cid);
		if (G.isNullable(clinic)) {
			throw appError(ERROR_CODE.TOKEN_INVALID);
		}
		return { clinic, claims: verified.claims, expiresAt: verified.expiresAt };
	};
	const view = (resolved: TResolvedStatus): TPatientStatusView =>
		viewOfState(resolved, deps.store.load(resolved.clinic.id, resolved.claims.d));
	const recordView = (resolved: TResolvedStatus, requestId: string | null): void => {
		const appointmentId = resolved.claims.a;
		deps.audit.recordOnce({
			clinicId: resolved.clinic.id,
			actor: PATIENT_ACTOR,
			action: AUDIT_ACTION.STATUS_VIEWED,
			targetType: G.isNullable(appointmentId) ? AUDIT_TARGET.TICKET : AUDIT_TARGET.APPOINTMENT,
			targetId: appointmentId ?? resolved.claims.t,
			requestId,
			details: {},
		});
	};
	return {
		resolve,
		view,
		viewOfState,
		recordView,
		cancel: (token: string, requestId: string | null): TPatientStatusView => {
			const resolved = resolve(token);
			const appointment = appointmentOf(resolved);
			if (G.isNullable(appointment) || appointment.status !== APPOINTMENT_STATUS.BOOKED) {
				throw appError(ERROR_CODE.APPOINTMENT_NOT_ACTIVE);
			}
			const actor = PATIENT_ACTOR;
			deps.db.transaction((): void => {
				deps.appointments.setStatus(
					resolved.clinic.id,
					appointment.id,
					APPOINTMENT_STATUS.CANCELLED,
					deps.clock(),
				);
				deps.audit.record({
					clinicId: resolved.clinic.id,
					actor,
					action: AUDIT_ACTION.APPOINTMENT_CANCELLED,
					targetType: AUDIT_TARGET.APPOINTMENT,
					targetId: appointment.id,
					requestId,
					details: { [AUDIT_DETAIL.BOOKING_CODE]: appointment.bookingCode },
				});
				if (appointment.serviceDate === deps.queue.today(resolved.clinic)) {
					deps.queue.execute({
						clinic: resolved.clinic,
						command: {
							type: QUEUE_COMMAND.RELEASE_SLOT,
							roomId: appointment.roomId,
							slotAt: appointment.slotAt,
						},
						actor,
						requestId,
						audit: null,
					});
				}
			});
			return view(resolved);
		},
	};
};
