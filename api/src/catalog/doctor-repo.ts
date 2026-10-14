import type { TDoctorView } from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import type { TDb } from "../platform/db/database.ts";

type TDoctorRow = {
	id: string;
	clinic_id: string;
	name: string;
	specialty: string;
	active: number;
};

export type TDoctorInsert = {
	id: string;
	clinicId: string;
	name: string;
	specialty: string;
	createdAt: number;
};

export type TDoctorRepo = {
	insert: (doctor: TDoctorInsert) => void;
	list: (clinicId: string) => readonly TDoctorView[];
	findById: (clinicId: string, doctorId: string) => TDoctorView | null;
	names: (clinicId: string) => Readonly<Record<string, string>>;
};

const toDoctor = (row: TDoctorRow): TDoctorView => ({
	id: row.id,
	name: row.name,
	specialty: row.specialty,
	active: row.active === 1,
});

const SELECT = "SELECT id, clinic_id, name, specialty, active FROM doctors";

export const doctorRepo = (db: TDb): TDoctorRepo => {
	const list = (clinicId: string): readonly TDoctorView[] =>
		A.map(db.all<TDoctorRow>(`${SELECT} WHERE clinic_id = ? ORDER BY name`, clinicId), toDoctor);
	return {
		insert: (doctor: TDoctorInsert): void => {
			db.run(
				"INSERT INTO doctors (id, clinic_id, name, specialty, active, created_at) VALUES (?, ?, ?, ?, 1, ?)",
				doctor.id,
				doctor.clinicId,
				doctor.name,
				doctor.specialty,
				doctor.createdAt,
			);
		},
		list,
		findById: (clinicId: string, doctorId: string): TDoctorView | null => {
			const row = db.get<TDoctorRow>(`${SELECT} WHERE clinic_id = ? AND id = ?`, clinicId, doctorId);
			return G.isNullable(row) ? null : toDoctor(row);
		},
		names: (clinicId: string): Readonly<Record<string, string>> =>
			D.fromPairs(
				A.map(list(clinicId), (doctor: TDoctorView): readonly [string, string] => [doctor.id, doctor.name]),
			),
	};
};
