import {
	NOTIFICATION_CHANNEL,
	NOTIFICATION_KIND,
	TIMEZONE_LABEL,
	type TNotificationKind,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import type { TAppointment } from "../appointments/appointment-repo.ts";
import type { TPatient, TPatientRepo } from "../appointments/patient-repo.ts";
import type { TStatusLinks } from "../auth/status-links.ts";
import type { TClinic } from "../catalog/clinic-repo.ts";
import { NOTIFICATION_LOCALE, NOTIFICATION_MESSAGE } from "../messages/notifications/message.ts";
import { ID_PREFIX, type TIdSource } from "../platform/ids.ts";
import type { TQueueEvent, TQueueState } from "../queue/queue-types.ts";
import { planQueueNotifications, type TNotificationIntent } from "./notification-planner.ts";
import { OUTBOX_STATUS, type TOutboxRepo } from "./outbox-repo.ts";

export type TNotificationWriter = {
	queueChanges: (
		clinic: TClinic,
		before: TQueueState,
		after: TQueueState,
		events: readonly TQueueEvent[],
		at: number,
	) => number;
	booking: (
		clinic: TClinic,
		appointment: TAppointment,
		patient: TPatient,
		kind: TNotificationKind,
		at: number,
	) => boolean;
};

export type TNotificationWriterDeps = {
	patients: TPatientRepo;
	outbox: TOutboxRepo;
	links: TStatusLinks;
	ids: TIdSource;
};

type TReachablePatient = TPatient & { phone: string };
type TTicketLabel = { id: string; number: string };

const reachable = (patient: TPatient | null): patient is TReachablePatient =>
	G.isNotNullable(patient) && patient.whatsappConsent && G.isNotNullable(patient.phone);

const dateLabel = (clinic: TClinic, epochMs: number): string =>
	new Intl.DateTimeFormat(NOTIFICATION_LOCALE, {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: clinic.timezone,
	}).format(epochMs);

const timeLabel = (clinic: TClinic, epochMs: number): string =>
	new Intl.DateTimeFormat(NOTIFICATION_LOCALE, {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: clinic.timezone,
	}).format(epochMs);

export const createNotificationWriter = (deps: TNotificationWriterDeps): TNotificationWriter => {
	const enqueue = (
		clinic: TClinic,
		patient: TReachablePatient,
		kind: TNotificationKind,
		body: string,
		dedupeKey: string,
		ticket: TTicketLabel | null,
		at: number,
	): boolean =>
		deps.outbox.enqueue({
			id: deps.ids(ID_PREFIX.OUTBOX),
			clinicId: clinic.id,
			createdAt: at,
			kind,
			channel: NOTIFICATION_CHANNEL.WHATSAPP,
			toPhone: patient.phone,
			body,
			ticketId: ticket?.id ?? null,
			ticketNumber: ticket?.number ?? null,
			dedupeKey,
			status: OUTBOX_STATUS.PENDING,
			attempts: 0,
			sentAt: null,
		});
	const ticketBody = (clinic: TClinic, intent: TNotificationIntent, link: string): string => {
		const params = {
			clinicName: clinic.name,
			number: intent.number,
			roomName: intent.roomName,
			position: intent.position,
			link,
		};
		return match(intent.kind)
			.with(NOTIFICATION_KIND.CHECKED_IN, (): string => NOTIFICATION_MESSAGE.CHECKED_IN(params))
			.with(NOTIFICATION_KIND.POSITION_NEAR, (): string => NOTIFICATION_MESSAGE.POSITION_NEAR(params))
			.with(NOTIFICATION_KIND.CALLED, (): string => NOTIFICATION_MESSAGE.CALLED(params))
			.with(NOTIFICATION_KIND.RECALLED, (): string => NOTIFICATION_MESSAGE.RECALLED(params))
			.with(NOTIFICATION_KIND.TRANSFERRED, (): string => NOTIFICATION_MESSAGE.TRANSFERRED(params))
			.otherwise((): string => NOTIFICATION_MESSAGE.CALLED(params));
	};
	return {
		queueChanges: (
			clinic: TClinic,
			before: TQueueState,
			after: TQueueState,
			events: readonly TQueueEvent[],
			at: number,
		): number =>
			A.length(
				A.filter(planQueueNotifications(before, after, events), (intent: TNotificationIntent): boolean => {
					const ticket = after.tickets[intent.ticketId];
					const patient = G.isNullable(ticket) ? null : deps.patients.findById(clinic.id, ticket.patientRef);
					if (G.isNullable(ticket) || !reachable(patient) || G.isNullable(after.serviceDate)) {
						return false;
					}
					const link = deps.links.issue(clinic, {
						serviceDate: after.serviceDate,
						ticketId: ticket.ticketId,
						appointmentId: ticket.appointmentId,
					});
					const body = ticketBody(clinic, intent, link.url);
					return enqueue(
						clinic,
						patient,
						intent.kind,
						body,
						intent.dedupeKey,
						{ id: ticket.ticketId, number: ticket.number },
						at,
					);
				}),
			),
		booking: (
			clinic: TClinic,
			appointment: TAppointment,
			patient: TPatient,
			kind: TNotificationKind,
			at: number,
		): boolean => {
			if (!reachable(patient)) {
				return false;
			}
			const link = deps.links.issue(clinic, {
				serviceDate: appointment.serviceDate,
				ticketId: null,
				appointmentId: appointment.id,
			});
			const params = {
				clinicName: clinic.name,
				dateLabel: dateLabel(clinic, appointment.slotAt),
				time: timeLabel(clinic, appointment.slotAt),
				zone: TIMEZONE_LABEL[clinic.timezone],
				bookingCode: appointment.bookingCode,
				link: link.url,
			};
			const body =
				kind === NOTIFICATION_KIND.REMINDER
					? NOTIFICATION_MESSAGE.REMINDER(params)
					: NOTIFICATION_MESSAGE.BOOKING_CONFIRMED(params);
			return enqueue(clinic, patient, kind, body, `${appointment.id}:${kind}`, null, at);
		},
	};
};
