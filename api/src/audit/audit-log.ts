import type { TAuditAction } from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import type { TClock } from "../platform/clock.ts";
import { ID_PREFIX, type TIdSource } from "../platform/ids.ts";
import type { TActor } from "../queue/queue-types.ts";
import type { TAuditRepo } from "./audit-repo.ts";

export type TAuditEntry = {
	clinicId: string;
	actor: TActor;
	action: TAuditAction;
	targetType: string | null;
	targetId: string | null;
	requestId: string | null;
	details: Readonly<Record<string, unknown>>;
};

export type TAuditLog = {
	record: (entry: TAuditEntry) => void;
	recordOnce: (entry: TAuditEntry) => boolean;
};

export const AUDIT_TARGET = {
	TICKET: "ticket",
	ROOM: "room",
	APPOINTMENT: "appointment",
	STAFF: "staff",
	DOCTOR: "doctor",
	SCHEDULE: "schedule",
	QUEUE: "queue",
} as const;

export const createAuditLog = (repo: TAuditRepo, ids: TIdSource, clock: TClock): TAuditLog => {
	const record = (entry: TAuditEntry): void =>
		repo.insert({
			id: ids(ID_PREFIX.AUDIT),
			clinicId: entry.clinicId,
			at: clock(),
			actorType: entry.actor.type,
			actorId: entry.actor.id,
			action: entry.action,
			targetType: entry.targetType,
			targetId: entry.targetId,
			requestId: entry.requestId,
			details: entry.details,
		});
	const recordOnce = (entry: TAuditEntry): boolean => {
		const seen = G.isNotNullable(entry.targetId) && repo.exists(entry.clinicId, entry.action, entry.targetId);
		if (!seen) {
			record(entry);
		}
		return !seen;
	};
	return { record, recordOnce };
};
