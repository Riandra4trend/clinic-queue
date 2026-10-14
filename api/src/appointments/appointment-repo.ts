import { APPOINTMENT_STATUS, type TAppointmentStatus } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TNoShowCount } from "../noshow/no-show-rates.ts";
import type { TDb } from "../platform/db/database.ts";
import {
	CONSENTED_BOOKINGS,
	HOLDS_SLOT,
	KNOWN_OUTCOME,
	one,
	SELECT,
	type TAppointment,
	type TAppointmentRow,
	type TCountRow,
	type TNoShowRow,
	type TSlotRow,
	toAppointment,
} from "./appointment-rows.ts";

export type { TAppointment } from "./appointment-rows.ts";

export type TAppointmentRepo = {
	insert: (appointment: TAppointment, createdAt: number) => void;
	findById: (clinicId: string, appointmentId: string) => TAppointment | null;
	findByCode: (clinicId: string, bookingCode: string) => TAppointment | null;
	findByTicket: (clinicId: string, ticketId: string) => TAppointment | null;
	listForDate: (clinicId: string, serviceDate: string) => readonly TAppointment[];
	activeSlots: (clinicId: string, roomId: string, serviceDate: string) => readonly number[];
	setStatus: (clinicId: string, appointmentId: string, status: TAppointmentStatus, at: number) => void;
	markCheckedIn: (clinicId: string, appointmentId: string, ticketId: string, at: number) => void;
	codeTaken: (clinicId: string, bookingCode: string) => boolean;
	noShowCounts: (clinicId: string, fromDate: string, toDate: string) => readonly TNoShowCount[];
	countForSession: (clinicId: string, scheduleId: string, serviceDate: string) => number;
	markUnarrivedNoShow: (clinicId: string, serviceDate: string, at: number) => number;
	bookedWithConsent: (clinicId: string, serviceDate: string) => readonly TAppointment[];
};

export const appointmentRepo = (db: TDb): TAppointmentRepo => ({
	insert: (appointment: TAppointment, createdAt: number): void => {
		db.run(
			`INSERT INTO appointments (id, clinic_id, booking_code, patient_id, doctor_id, room_id, schedule_id, service_date,
				slot_at, slot_minutes, slot_type, status, channel, ticket_id, checked_in_at, created_at, updated_at)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			appointment.id,
			appointment.clinicId,
			appointment.bookingCode,
			appointment.patientId,
			appointment.doctorId,
			appointment.roomId,
			appointment.scheduleId,
			appointment.serviceDate,
			appointment.slotAt,
			appointment.slotMinutes,
			appointment.slotType,
			appointment.status,
			appointment.channel,
			appointment.ticketId,
			appointment.checkedInAt,
			createdAt,
			createdAt,
		);
	},
	findById: (clinicId: string, appointmentId: string): TAppointment | null =>
		one(db.get<TAppointmentRow>(`${SELECT} WHERE clinic_id = ? AND id = ?`, clinicId, appointmentId)),
	findByCode: (clinicId: string, bookingCode: string): TAppointment | null =>
		one(db.get<TAppointmentRow>(`${SELECT} WHERE clinic_id = ? AND booking_code = ?`, clinicId, bookingCode)),
	findByTicket: (clinicId: string, ticketId: string): TAppointment | null =>
		one(db.get<TAppointmentRow>(`${SELECT} WHERE clinic_id = ? AND ticket_id = ?`, clinicId, ticketId)),
	listForDate: (clinicId: string, serviceDate: string): readonly TAppointment[] =>
		A.map(
			db.all<TAppointmentRow>(
				`${SELECT} WHERE clinic_id = ? AND service_date = ? ORDER BY slot_at`,
				clinicId,
				serviceDate,
			),
			toAppointment,
		),
	activeSlots: (clinicId: string, roomId: string, serviceDate: string): readonly number[] =>
		A.map(
			db.all<TSlotRow>(
				`SELECT slot_at FROM appointments WHERE clinic_id = ? AND room_id = ? AND service_date = ? AND ${HOLDS_SLOT}`,
				clinicId,
				roomId,
				serviceDate,
			),
			(row: TSlotRow): number => row.slot_at,
		),
	setStatus: (clinicId: string, appointmentId: string, status: TAppointmentStatus, at: number): void => {
		db.run(
			"UPDATE appointments SET status = ?, updated_at = ? WHERE clinic_id = ? AND id = ?",
			status,
			at,
			clinicId,
			appointmentId,
		);
	},
	markCheckedIn: (clinicId: string, appointmentId: string, ticketId: string, at: number): void => {
		db.run(
			"UPDATE appointments SET status = ?, ticket_id = ?, checked_in_at = ?, updated_at = ? WHERE clinic_id = ? AND id = ?",
			APPOINTMENT_STATUS.CHECKED_IN,
			ticketId,
			at,
			at,
			clinicId,
			appointmentId,
		);
	},
	codeTaken: (clinicId: string, bookingCode: string): boolean =>
		G.isNotNullable(
			db.get<TAppointmentRow>(`${SELECT} WHERE clinic_id = ? AND booking_code = ?`, clinicId, bookingCode),
		),
	noShowCounts: (clinicId: string, fromDate: string, toDate: string): readonly TNoShowCount[] =>
		A.map(
			db.all<TNoShowRow>(
				`SELECT slot_type, COUNT(*) AS booked, SUM(CASE WHEN status = '${APPOINTMENT_STATUS.NO_SHOW}' THEN 1 ELSE 0 END) AS no_shows
					FROM appointments WHERE clinic_id = ? AND service_date >= ? AND service_date < ? AND ${KNOWN_OUTCOME}
					GROUP BY slot_type ORDER BY slot_type`,
				clinicId,
				fromDate,
				toDate,
			),
			(row: TNoShowRow): TNoShowCount => ({
				slotType: row.slot_type,
				booked: row.booked,
				noShows: row.no_shows,
			}),
		),
	countForSession: (clinicId: string, scheduleId: string, serviceDate: string): number =>
		db.get<TCountRow>(
			`SELECT COUNT(*) AS total FROM appointments WHERE clinic_id = ? AND schedule_id = ? AND service_date = ? AND ${HOLDS_SLOT}`,
			clinicId,
			scheduleId,
			serviceDate,
		)?.total ?? 0,
	markUnarrivedNoShow: (clinicId: string, serviceDate: string, at: number): number =>
		db.run(
			"UPDATE appointments SET status = ?, updated_at = ? WHERE clinic_id = ? AND service_date = ? AND status = ?",
			APPOINTMENT_STATUS.NO_SHOW,
			at,
			clinicId,
			serviceDate,
			APPOINTMENT_STATUS.BOOKED,
		).changes,
	bookedWithConsent: (clinicId: string, serviceDate: string): readonly TAppointment[] =>
		A.map(
			db.all<TAppointmentRow>(CONSENTED_BOOKINGS, clinicId, serviceDate, APPOINTMENT_STATUS.BOOKED),
			toAppointment,
		),
});
