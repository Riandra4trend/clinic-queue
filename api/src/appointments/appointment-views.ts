import type { TAppointmentView, TRoomView } from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TDoctorRepo } from "../catalog/doctor-repo.ts";
import type { TRoomRepo } from "../catalog/room-repo.ts";
import { maskPhone, REDACTED } from "../platform/redact.ts";
import type { TQueueState } from "../queue/queue-types.ts";
import type { TAppointment, TAppointmentRepo } from "./appointment-repo.ts";
import type { TPatient, TPatientRepo } from "./patient-repo.ts";

export type TAppointmentViews = {
	forDate: (clinic: TClinic, serviceDate: string, state: TQueueState) => readonly TAppointmentView[];
};

export type TAppointmentViewDeps = {
	appointments: TAppointmentRepo;
	patients: TPatientRepo;
	doctors: TDoctorRepo;
	rooms: TRoomRepo;
};

export const createAppointmentViews = (deps: TAppointmentViewDeps): TAppointmentViews => ({
	forDate: (clinic: TClinic, serviceDate: string, state: TQueueState): readonly TAppointmentView[] => {
		const appointments = deps.appointments.listForDate(clinic.id, serviceDate);
		const patients = D.fromPairs(
			A.map(
				deps.patients.findMany(
					clinic.id,
					A.map(appointments, (appointment: TAppointment): string => appointment.patientId),
				),
				(patient: TPatient): readonly [string, TPatient] => [patient.id, patient],
			),
		);
		const doctorNames = deps.doctors.names(clinic.id);
		const roomNames = D.fromPairs(
			A.map(deps.rooms.list(clinic.id), (room: TRoomView): readonly [string, string] => [room.id, room.name]),
		);
		return A.map(appointments, (appointment: TAppointment): TAppointmentView => {
			const patient = patients[appointment.patientId];
			const ticket = G.isNullable(appointment.ticketId) ? undefined : state.tickets[appointment.ticketId];
			return {
				id: appointment.id,
				bookingCode: appointment.bookingCode,
				patientName: patient?.fullName ?? REDACTED,
				phoneMasked: G.isNullable(patient?.phone) ? REDACTED : maskPhone(patient.phone),
				doctorId: appointment.doctorId,
				doctorName: doctorNames[appointment.doctorId] ?? appointment.doctorId,
				roomId: appointment.roomId,
				roomName: roomNames[appointment.roomId] ?? appointment.roomId,
				serviceDate: appointment.serviceDate,
				slotAt: appointment.slotAt,
				slotType: appointment.slotType,
				status: appointment.status,
				channel: appointment.channel,
				checkedInAt: appointment.checkedInAt,
				ticketNumber: ticket?.number ?? null,
			};
		});
	},
});
