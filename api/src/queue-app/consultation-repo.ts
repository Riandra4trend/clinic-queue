import { A, D } from "@mobily/ts-belt";
import type { TDb } from "../platform/db/database.ts";

export type TConsultation = {
	ticketId: string;
	clinicId: string;
	doctorId: string | null;
	roomId: string;
	serviceDate: string;
	calledAt: number;
	endedAt: number;
};

type TDurationRow = { duration_ms: number };
type TDoctorDurationRow = { doctor_id: string; duration_ms: number };
type TDurationGroups = Partial<Record<string, readonly TDoctorDurationRow[]>>;

export type TConsultationRepo = {
	insert: (consultation: TConsultation) => void;
	recentForDoctor: (clinicId: string, doctorId: string, since: number, limit: number) => readonly number[];
	recentForClinic: (clinicId: string, since: number, limit: number) => readonly number[];
	recentByDoctor: (clinicId: string, since: number) => Readonly<Record<string, readonly number[]>>;
};

const durations = (rows: readonly TDurationRow[]): readonly number[] =>
	A.map(rows, (row: TDurationRow): number => row.duration_ms);

export const consultationRepo = (db: TDb): TConsultationRepo => ({
	insert: (consultation: TConsultation): void => {
		db.run(
			`INSERT OR IGNORE INTO consultations (ticket_id, clinic_id, doctor_id, room_id, service_date, called_at, ended_at, duration_ms)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
			consultation.ticketId,
			consultation.clinicId,
			consultation.doctorId,
			consultation.roomId,
			consultation.serviceDate,
			consultation.calledAt,
			consultation.endedAt,
			consultation.endedAt - consultation.calledAt,
		);
	},
	recentForDoctor: (clinicId: string, doctorId: string, since: number, limit: number): readonly number[] =>
		durations(
			db.all<TDurationRow>(
				`SELECT duration_ms FROM consultations WHERE clinic_id = ? AND doctor_id = ? AND ended_at >= ?
					ORDER BY ended_at DESC LIMIT ?`,
				clinicId,
				doctorId,
				since,
				limit,
			),
		),
	recentForClinic: (clinicId: string, since: number, limit: number): readonly number[] =>
		durations(
			db.all<TDurationRow>(
				"SELECT duration_ms FROM consultations WHERE clinic_id = ? AND ended_at >= ? ORDER BY ended_at DESC LIMIT ?",
				clinicId,
				since,
				limit,
			),
		),
	recentByDoctor: (clinicId: string, since: number): Readonly<Record<string, readonly number[]>> => {
		const rows = db.all<TDoctorDurationRow>(
			`SELECT doctor_id, duration_ms FROM consultations WHERE clinic_id = ? AND ended_at >= ? AND doctor_id IS NOT NULL
				ORDER BY ended_at DESC`,
			clinicId,
			since,
		);
		const grouped: TDurationGroups = A.groupBy(rows, (row: TDoctorDurationRow): string => row.doctor_id);
		return D.map<TDurationGroups, readonly number[]>(
			grouped,
			(group: readonly TDoctorDurationRow[] | undefined): readonly number[] => durations(group ?? []),
		);
	},
});
