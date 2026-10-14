import { A, D, G } from "@mobily/ts-belt";
import type { TDb } from "../platform/db/database.ts";
import { maskPhone } from "../platform/redact.ts";
import type { TPatientDirectoryEntry } from "../projections/staff-view.ts";

type TPatientRow = {
	id: string;
	clinic_id: string;
	full_name: string;
	phone: string | null;
	birth_year: number | null;
	whatsapp_consent: number;
};

export type TPatient = {
	id: string;
	clinicId: string;
	fullName: string;
	phone: string | null;
	birthYear: number | null;
	whatsappConsent: boolean;
};

export type TPatientRepo = {
	insert: (patient: TPatient, createdAt: number) => void;
	findById: (clinicId: string, patientId: string) => TPatient | null;
	findMany: (clinicId: string, patientIds: readonly string[]) => readonly TPatient[];
	directory: (
		clinicId: string,
		patientIds: readonly string[],
	) => Readonly<Record<string, TPatientDirectoryEntry>>;
};

const toPatient = (row: TPatientRow): TPatient => ({
	id: row.id,
	clinicId: row.clinic_id,
	fullName: row.full_name,
	phone: row.phone,
	birthYear: row.birth_year,
	whatsappConsent: row.whatsapp_consent === 1,
});

const SELECT = "SELECT id, clinic_id, full_name, phone, birth_year, whatsapp_consent FROM patients";

export const patientRepo = (db: TDb): TPatientRepo => {
	const findMany = (clinicId: string, patientIds: readonly string[]): readonly TPatient[] =>
		A.isEmpty(patientIds)
			? []
			: A.map(
					db.all<TPatientRow>(
						`${SELECT} WHERE clinic_id = ? AND id IN (SELECT value FROM json_each(?))`,
						clinicId,
						JSON.stringify(patientIds),
					),
					toPatient,
				);
	return {
		insert: (patient: TPatient, createdAt: number): void => {
			db.run(
				`INSERT INTO patients (id, clinic_id, full_name, phone, birth_year, whatsapp_consent, created_at)
					VALUES (?, ?, ?, ?, ?, ?, ?)`,
				patient.id,
				patient.clinicId,
				patient.fullName,
				patient.phone,
				patient.birthYear,
				patient.whatsappConsent ? 1 : 0,
				createdAt,
			);
		},
		findById: (clinicId: string, patientId: string): TPatient | null => {
			const row = db.get<TPatientRow>(`${SELECT} WHERE clinic_id = ? AND id = ?`, clinicId, patientId);
			return G.isNullable(row) ? null : toPatient(row);
		},
		findMany,
		directory: (
			clinicId: string,
			patientIds: readonly string[],
		): Readonly<Record<string, TPatientDirectoryEntry>> =>
			D.fromPairs(
				A.map(
					findMany(clinicId, patientIds),
					(patient: TPatient): readonly [string, TPatientDirectoryEntry] => [
						patient.id,
						{
							fullName: patient.fullName,
							phoneMasked: G.isNullable(patient.phone) ? null : maskPhone(patient.phone),
						},
					],
				),
			),
	};
};

const INITIAL_SEPARATOR = ". ";
const INITIAL_LETTERS = 2;
const NO_INITIALS = "-";
const WHITESPACE = /\s+/;

export const initialsOf = (fullName: string): string => {
	const parts = A.filter(fullName.trim().split(WHITESPACE), (part: string): boolean => part.length > 0);
	const letters = A.map(A.take(parts, INITIAL_LETTERS), (part: string): string =>
		part.charAt(0).toUpperCase(),
	);
	return A.isEmpty(letters) ? NO_INITIALS : `${A.join(letters, INITIAL_SEPARATOR)}.`;
};
