import {
	CLINIC_TIMEZONE,
	isClinicTimezone,
	queuePolicySchema,
	type TClinicSummary,
	type TClinicTimezone,
	type TQueuePolicy,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TDb } from "../platform/db/database.ts";
import { DEFAULT_POLICY } from "../queue/ordering.ts";

type TClinicRow = {
	id: string;
	slug: string;
	code: string;
	name: string;
	city: string;
	timezone: string;
	policy_json: string;
	created_at: number;
};

export type TClinic = {
	id: string;
	slug: string;
	code: string;
	name: string;
	city: string;
	timezone: TClinicTimezone;
	policy: TQueuePolicy;
};

export type TClinicInsert = TClinic & { createdAt: number };

const toClinic = (row: TClinicRow): TClinic => {
	const policy = queuePolicySchema.safeParse(JSON.parse(row.policy_json));
	return {
		id: row.id,
		slug: row.slug,
		code: row.code,
		name: row.name,
		city: row.city,
		timezone: isClinicTimezone(row.timezone) ? row.timezone : CLINIC_TIMEZONE.WIB,
		policy: policy.success ? policy.data : DEFAULT_POLICY,
	};
};

export const toClinicSummary = (clinic: TClinic): TClinicSummary => ({
	id: clinic.id,
	slug: clinic.slug,
	name: clinic.name,
	city: clinic.city,
	timezone: clinic.timezone,
});

const SELECT = "SELECT id, slug, code, name, city, timezone, policy_json, created_at FROM clinics";

export type TClinicRepo = {
	insert: (clinic: TClinicInsert) => void;
	findById: (clinicId: string) => TClinic | null;
	findBySlug: (slug: string) => TClinic | null;
	list: () => readonly TClinic[];
};

export const clinicRepo = (db: TDb): TClinicRepo => ({
	insert: (clinic: TClinicInsert): void => {
		db.run(
			"INSERT INTO clinics (id, slug, code, name, city, timezone, policy_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
			clinic.id,
			clinic.slug,
			clinic.code,
			clinic.name,
			clinic.city,
			clinic.timezone,
			JSON.stringify(clinic.policy),
			clinic.createdAt,
		);
	},
	findById: (clinicId: string): TClinic | null => {
		const row = db.get<TClinicRow>(`${SELECT} WHERE id = ?`, clinicId);
		return G.isNullable(row) ? null : toClinic(row);
	},
	findBySlug: (slug: string): TClinic | null => {
		const row = db.get<TClinicRow>(`${SELECT} WHERE slug = ?`, slug);
		return G.isNullable(row) ? null : toClinic(row);
	},
	list: (): readonly TClinic[] => A.map(db.all<TClinicRow>(`${SELECT} ORDER BY name`), toClinic),
});
