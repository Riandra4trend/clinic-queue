import type { TAuditEntryView, TOutboxMessageView } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TStaffRecord, TStaffRepo } from "../catalog/staff-repo.ts";
import type { TOutboxMessage, TOutboxRepo } from "../notify/outbox-repo.ts";
import { maskPhone } from "../platform/redact.ts";
import type { TAuditRecord, TAuditRepo } from "./audit-repo.ts";

export const AUDIT_PAGE = 150;
export const OUTBOX_PAGE = 60;

export type TActivityViews = {
	audit: (clinicId: string) => readonly TAuditEntryView[];
	outbox: (clinicId: string) => readonly TOutboxMessageView[];
};

export type TActivityDeps = {
	audit: TAuditRepo;
	outbox: TOutboxRepo;
	staff: TStaffRepo;
};

export const createActivityViews = (deps: TActivityDeps): TActivityViews => ({
	audit: (clinicId: string): readonly TAuditEntryView[] => {
		const staff = deps.staff.names(clinicId);
		return A.map(deps.audit.list(clinicId, AUDIT_PAGE), (record: TAuditRecord): TAuditEntryView => {
			const actor: TStaffRecord | undefined = G.isNullable(record.actorId)
				? undefined
				: staff[record.actorId];
			return {
				id: record.id,
				at: record.at,
				actorType: record.actorType,
				actorName: actor?.displayName ?? null,
				actorRole: actor?.role ?? null,
				action: record.action,
				targetType: record.targetType,
				targetId: record.targetId,
				requestId: record.requestId,
				details: record.details,
			};
		});
	},
	outbox: (clinicId: string): readonly TOutboxMessageView[] =>
		A.map(
			deps.outbox.list(clinicId, OUTBOX_PAGE),
			(message: TOutboxMessage): TOutboxMessageView => ({
				id: message.id,
				at: message.createdAt,
				kind: message.kind,
				toMasked: maskPhone(message.toPhone),
				body: message.body,
				ticketNumber: message.ticketNumber,
			}),
		),
});
