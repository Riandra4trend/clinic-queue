import type { TRole, TStaffIdentity } from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import type { TDb } from "../platform/db/database.ts";

type TStaffRow = {
	id: string;
	clinic_id: string;
	username: string;
	display_name: string;
	role: TRole;
	doctor_id: string | null;
	pin_hash: string;
};

export type TStaffRecord = TStaffIdentity & {
	clinicId: string;
	username: string;
	pinHash: string;
};

export type TStaffInsert = TStaffRecord & { createdAt: number };

export type TStaffRepo = {
	insert: (staff: TStaffInsert) => void;
	findByUsername: (clinicId: string, username: string) => TStaffRecord | null;
	findById: (clinicId: string, staffId: string) => TStaffRecord | null;
	list: (clinicId: string) => readonly TStaffRecord[];
	names: (clinicId: string) => Readonly<Record<string, TStaffRecord>>;
};

const toStaff = (row: TStaffRow): TStaffRecord => ({
	id: row.id,
	clinicId: row.clinic_id,
	username: row.username,
	displayName: row.display_name,
	role: row.role,
	doctorId: row.doctor_id,
	pinHash: row.pin_hash,
});

const SELECT = "SELECT id, clinic_id, username, display_name, role, doctor_id, pin_hash FROM staff";

export const toStaffIdentity = (staff: TStaffRecord): TStaffIdentity => ({
	id: staff.id,
	displayName: staff.displayName,
	role: staff.role,
	doctorId: staff.doctorId,
});

export const staffRepo = (db: TDb): TStaffRepo => {
	const list = (clinicId: string): readonly TStaffRecord[] =>
		A.map(db.all<TStaffRow>(`${SELECT} WHERE clinic_id = ? ORDER BY role, username`, clinicId), toStaff);
	return {
		insert: (staff: TStaffInsert): void => {
			db.run(
				`INSERT INTO staff (id, clinic_id, username, display_name, role, doctor_id, pin_hash, created_at)
					VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
				staff.id,
				staff.clinicId,
				staff.username,
				staff.displayName,
				staff.role,
				staff.doctorId,
				staff.pinHash,
				staff.createdAt,
			);
		},
		findByUsername: (clinicId: string, username: string): TStaffRecord | null => {
			const row = db.get<TStaffRow>(`${SELECT} WHERE clinic_id = ? AND username = ?`, clinicId, username);
			return G.isNullable(row) ? null : toStaff(row);
		},
		findById: (clinicId: string, staffId: string): TStaffRecord | null => {
			const row = db.get<TStaffRow>(`${SELECT} WHERE clinic_id = ? AND id = ?`, clinicId, staffId);
			return G.isNullable(row) ? null : toStaff(row);
		},
		list,
		names: (clinicId: string): Readonly<Record<string, TStaffRecord>> =>
			D.fromPairs(
				A.map(list(clinicId), (staff: TStaffRecord): readonly [string, TStaffRecord] => [staff.id, staff]),
			),
	};
};
