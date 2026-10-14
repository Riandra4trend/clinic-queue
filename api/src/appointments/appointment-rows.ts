import {
	APPOINTMENT_STATUS,
	type TAppointmentStatus,
	type TBookingChannel,
	type TSlotType,
} from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";

export type TAppointmentRow = {
	id: string;
	clinic_id: string;
	booking_code: string;
	patient_id: string;
	doctor_id: string;
	room_id: string;
	schedule_id: string;
	service_date: string;
	slot_at: number;
	slot_minutes: number;
	slot_type: TSlotType;
	status: TAppointmentStatus;
	channel: TBookingChannel;
	ticket_id: string | null;
	checked_in_at: number | null;
};

export type TSlotRow = { slot_at: number };
export type TNoShowRow = { slot_type: TSlotType; booked: number; no_shows: number };
export type TCountRow = { total: number };

export type TAppointment = {
	id: string;
	clinicId: string;
	bookingCode: string;
	patientId: string;
	doctorId: string;
	roomId: string;
	scheduleId: string;
	serviceDate: string;
	slotAt: number;
	slotMinutes: number;
	slotType: TSlotType;
	status: TAppointmentStatus;
	channel: TBookingChannel;
	ticketId: string | null;
	checkedInAt: number | null;
};

export const toAppointment = (row: TAppointmentRow): TAppointment => ({
	id: row.id,
	clinicId: row.clinic_id,
	bookingCode: row.booking_code,
	patientId: row.patient_id,
	doctorId: row.doctor_id,
	roomId: row.room_id,
	scheduleId: row.schedule_id,
	serviceDate: row.service_date,
	slotAt: row.slot_at,
	slotMinutes: row.slot_minutes,
	slotType: row.slot_type,
	status: row.status,
	channel: row.channel,
	ticketId: row.ticket_id,
	checkedInAt: row.checked_in_at,
});

export const SELECT = `SELECT id, clinic_id, booking_code, patient_id, doctor_id, room_id, schedule_id, service_date, slot_at,
	slot_minutes, slot_type, status, channel, ticket_id, checked_in_at FROM appointments`;
export const HOLDS_SLOT = `status IN ('${APPOINTMENT_STATUS.BOOKED}', '${APPOINTMENT_STATUS.CHECKED_IN}', '${APPOINTMENT_STATUS.COMPLETED}')`;
export const KNOWN_OUTCOME = `status IN ('${APPOINTMENT_STATUS.COMPLETED}', '${APPOINTMENT_STATUS.NO_SHOW}', '${APPOINTMENT_STATUS.CHECKED_IN}')`;

export const CONSENTED_BOOKINGS = `${SELECT} WHERE clinic_id = ? AND service_date = ? AND status = ?
	AND patient_id IN (SELECT id FROM patients WHERE whatsapp_consent = 1 AND phone IS NOT NULL) ORDER BY slot_at`;

export const one = (row: TAppointmentRow | undefined): TAppointment | null =>
	G.isNullable(row) ? null : toAppointment(row);
