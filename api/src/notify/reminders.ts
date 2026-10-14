import {
	APPOINTMENT_STATUS,
	AUDIT_ACTION,
	AUDIT_DETAIL,
	NOTIFICATION_KIND,
	type TRemindersResult,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TAppointment, TAppointmentRepo } from "../appointments/appointment-repo.ts";
import type { TPatientRepo } from "../appointments/patient-repo.ts";
import { AUDIT_TARGET, type TAuditLog } from "../audit/audit-log.ts";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TClock } from "../platform/clock.ts";
import type { TDb } from "../platform/db/database.ts";
import type { TActor } from "../queue/queue-types.ts";
import type { TNotificationWriter } from "./notification-writer.ts";

export type TReminders = {
	send: (clinic: TClinic, serviceDate: string, actor: TActor, requestId: string | null) => TRemindersResult;
};

export type TRemindersDeps = {
	db: TDb;
	clock: TClock;
	appointments: TAppointmentRepo;
	patients: TPatientRepo;
	notifications: TNotificationWriter;
	audit: TAuditLog;
	afterCommit: () => void;
};

export const createReminders = (deps: TRemindersDeps): TReminders => ({
	send: (clinic: TClinic, serviceDate: string, actor: TActor, requestId: string | null): TRemindersResult => {
		const booked = A.filter(
			deps.appointments.listForDate(clinic.id, serviceDate),
			(appointment: TAppointment): boolean => appointment.status === APPOINTMENT_STATUS.BOOKED,
		);
		const consented = deps.appointments.bookedWithConsent(clinic.id, serviceDate);
		const sent = deps.db.transaction((): number => {
			const queued = A.filter(consented, (appointment: TAppointment): boolean => {
				const patient = deps.patients.findById(clinic.id, appointment.patientId);
				return (
					G.isNotNullable(patient) &&
					deps.notifications.booking(clinic, appointment, patient, NOTIFICATION_KIND.REMINDER, deps.clock())
				);
			});
			deps.audit.record({
				clinicId: clinic.id,
				actor,
				action: AUDIT_ACTION.REMINDERS_SENT,
				targetType: AUDIT_TARGET.QUEUE,
				targetId: serviceDate,
				requestId,
				details: { [AUDIT_DETAIL.QUEUED]: A.length(queued) },
			});
			return A.length(queued);
		});
		deps.afterCommit();
		return { date: serviceDate, sent, skippedWithoutConsent: A.length(booked) - A.length(consented) };
	},
});
