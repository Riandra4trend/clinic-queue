import {
	APPOINTMENT_STATUS,
	AUDIT_ACTION,
	AUDIT_DETAIL,
	ERROR_CODE,
	NOTIFICATION_KIND,
	type TBookingChannel,
	type TBookingConfirmation,
	type TBookingInput,
	type TDoctorSlotsView,
	type TSessionSlotsView,
	type TSlotView,
	toServiceDate,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { AUDIT_TARGET, type TAuditLog } from "../audit/audit-log.ts";
import type { TStatusLinks } from "../auth/status-links.ts";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TDoctorRepo } from "../catalog/doctor-repo.ts";
import type { TSchedule } from "../catalog/schedule-repo.ts";
import type { TNotificationWriter } from "../notify/notification-writer.ts";
import type { TClock } from "../platform/clock.ts";
import type { TDb } from "../platform/db/database.ts";
import { appError } from "../platform/errors.ts";
import { bookingCode, ID_PREFIX, type TIdSource } from "../platform/ids.ts";
import { QUEUE_COMMAND } from "../queue/queue-commands.ts";
import type { TActor } from "../queue/queue-types.ts";
import type { TQueueService } from "../queue-app/queue-service.ts";
import type { TAppointment, TAppointmentRepo } from "./appointment-repo.ts";
import type { TPatient, TPatientRepo } from "./patient-repo.ts";
import type { TSlotService } from "./slot-service.ts";

const CODE_ATTEMPTS = 5;
const SQLITE_CONSTRAINT_UNIQUE = 2067;

export type TBookingRequest = {
	clinic: TClinic;
	input: TBookingInput;
	channel: TBookingChannel;
	actor: TActor;
	requestId: string | null;
};

export type TBookingService = {
	book: (request: TBookingRequest) => TBookingConfirmation;
};

export type TBookingDeps = {
	db: TDb;
	clock: TClock;
	ids: TIdSource;
	doctors: TDoctorRepo;
	patients: TPatientRepo;
	appointments: TAppointmentRepo;
	slots: TSlotService;
	queue: TQueueService;
	notifications: TNotificationWriter;
	links: TStatusLinks;
	audit: TAuditLog;
};

const isUniqueViolation = (error: unknown): boolean =>
	(error as { errcode?: number } | null)?.errcode === SQLITE_CONSTRAINT_UNIQUE;

const slotOpen = (view: TDoctorSlotsView, slotAt: number): boolean =>
	A.some(view.sessions, (session: TSessionSlotsView): boolean =>
		A.some(session.slots, (slot: TSlotView): boolean => slot.slotAt === slotAt && slot.available),
	);

export const createBookingService = (deps: TBookingDeps): TBookingService => {
	const freshCode = (clinic: TClinic, attempt: number): string => {
		const code = bookingCode(clinic.code);
		return deps.appointments.codeTaken(clinic.id, code) && attempt < CODE_ATTEMPTS
			? freshCode(clinic, attempt + 1)
			: code;
	};
	const sessionFor = (request: TBookingRequest): TSchedule => {
		const schedule = deps.slots.findSession(request.clinic, request.input.doctorId, request.input.slotAt);
		const serviceDate = toServiceDate(request.input.slotAt, request.clinic.timezone);
		const open =
			G.isNotNullable(schedule) &&
			slotOpen(
				deps.slots.forDoctor(request.clinic, request.input.doctorId, serviceDate),
				request.input.slotAt,
			);
		if (G.isNullable(schedule) || !open) {
			throw appError(ERROR_CODE.SLOT_UNAVAILABLE);
		}
		return schedule;
	};
	const persist = (request: TBookingRequest, schedule: TSchedule): TAppointment => {
		const now = deps.clock();
		const patient: TPatient = {
			id: deps.ids(ID_PREFIX.PATIENT),
			clinicId: request.clinic.id,
			fullName: request.input.patient.fullName,
			phone: request.input.patient.phone,
			birthYear: request.input.patient.birthYear,
			whatsappConsent: request.input.patient.whatsappConsent,
		};
		const appointment: TAppointment = {
			id: deps.ids(ID_PREFIX.APPOINTMENT),
			clinicId: request.clinic.id,
			bookingCode: freshCode(request.clinic, 1),
			patientId: patient.id,
			doctorId: request.input.doctorId,
			roomId: schedule.roomId,
			scheduleId: schedule.id,
			serviceDate: toServiceDate(request.input.slotAt, request.clinic.timezone),
			slotAt: request.input.slotAt,
			slotMinutes: schedule.slotMinutes,
			slotType: schedule.slotType,
			status: APPOINTMENT_STATUS.BOOKED,
			channel: request.channel,
			ticketId: null,
			checkedInAt: null,
		};
		deps.patients.insert(patient, now);
		deps.appointments.insert(appointment, now);
		deps.notifications.booking(
			request.clinic,
			appointment,
			patient,
			NOTIFICATION_KIND.BOOKING_CONFIRMED,
			now,
		);
		deps.audit.record({
			clinicId: request.clinic.id,
			actor: request.actor,
			action: AUDIT_ACTION.APPOINTMENT_BOOKED,
			targetType: AUDIT_TARGET.APPOINTMENT,
			targetId: appointment.id,
			requestId: request.requestId,
			details: {
				[AUDIT_DETAIL.BOOKING_CODE]: appointment.bookingCode,
				[AUDIT_DETAIL.CHANNEL]: request.channel,
			},
		});
		if (appointment.serviceDate === deps.queue.today(request.clinic)) {
			deps.queue.execute({
				clinic: request.clinic,
				command: { type: QUEUE_COMMAND.BOOK_SLOT, roomId: appointment.roomId, slotAt: appointment.slotAt },
				actor: request.actor,
				requestId: request.requestId,
				audit: null,
			});
		}
		return appointment;
	};
	return {
		book: (request: TBookingRequest): TBookingConfirmation => {
			if (G.isNullable(deps.doctors.findById(request.clinic.id, request.input.doctorId))) {
				throw appError(ERROR_CODE.DOCTOR_NOT_FOUND);
			}
			const schedule = sessionFor(request);
			try {
				const appointment = deps.db.transaction((): TAppointment => persist(request, schedule));
				const link = deps.links.issue(request.clinic, {
					serviceDate: appointment.serviceDate,
					ticketId: null,
					appointmentId: appointment.id,
				});
				return {
					appointmentId: appointment.id,
					bookingCode: appointment.bookingCode,
					serviceDate: appointment.serviceDate,
					slotAt: appointment.slotAt,
					doctorName: deps.doctors.findById(request.clinic.id, appointment.doctorId)?.name ?? "",
					roomName: schedule.roomName,
					statusToken: link.token,
					expiresAt: link.expiresAt,
				};
			} catch (error) {
				throw isUniqueViolation(error) ? appError(ERROR_CODE.SLOT_UNAVAILABLE) : error;
			}
		},
	};
};
