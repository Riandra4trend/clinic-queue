import type { TActorType } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TDb } from "../platform/db/database.ts";

export type TAuditRecord = {
	id: string;
	clinicId: string;
	at: number;
	actorType: TActorType;
	actorId: string | null;
	action: string;
	targetType: string | null;
	targetId: string | null;
	requestId: string | null;
	details: Readonly<Record<string, unknown>>;
};

type TAuditRow = {
	id: string;
	clinic_id: string;
	at: number;
	actor_type: TActorType;
	actor_id: string | null;
	action: string;
	target_type: string | null;
	target_id: string | null;
	request_id: string | null;
	details_json: string;
};

type TFoundRow = {
	found: number;
};

export type TAuditRepo = {
	insert: (record: TAuditRecord) => void;
	list: (clinicId: string, limit: number) => readonly TAuditRecord[];
	exists: (clinicId: string, action: string, targetId: string) => boolean;
};

const toRecord = (row: TAuditRow): TAuditRecord => ({
	id: row.id,
	clinicId: row.clinic_id,
	at: row.at,
	actorType: row.actor_type,
	actorId: row.actor_id,
	action: row.action,
	targetType: row.target_type,
	targetId: row.target_id,
	requestId: row.request_id,
	details: JSON.parse(row.details_json) as Readonly<Record<string, unknown>>,
});

export const auditRepo = (db: TDb): TAuditRepo => ({
	insert: (record: TAuditRecord): void => {
		db.run(
			`INSERT INTO audit_log (id, clinic_id, at, actor_type, actor_id, action, target_type, target_id, request_id, details_json)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			record.id,
			record.clinicId,
			record.at,
			record.actorType,
			record.actorId,
			record.action,
			record.targetType,
			record.targetId,
			record.requestId,
			JSON.stringify(record.details),
		);
	},
	list: (clinicId: string, limit: number): readonly TAuditRecord[] =>
		A.map(
			db.all<TAuditRow>(
				`SELECT id, clinic_id, at, actor_type, actor_id, action, target_type, target_id, request_id, details_json
					FROM audit_log WHERE clinic_id = ? ORDER BY at DESC, id DESC LIMIT ?`,
				clinicId,
				limit,
			),
			toRecord,
		),
	exists: (clinicId: string, action: string, targetId: string): boolean =>
		G.isNotNullable(
			db.get<TFoundRow>(
				"SELECT 1 AS found FROM audit_log WHERE clinic_id = ? AND target_id = ? AND action = ? LIMIT 1",
				clinicId,
				targetId,
				action,
			),
		),
});
