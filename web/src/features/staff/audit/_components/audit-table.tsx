import { ACTOR_TYPE, AUDIT_DETAIL, type TAuditEntryView } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { ErrorState, Skeleton } from "../../../../components/state-views.tsx";
import { Card, CardHeader } from "../../../../components/surface.tsx";
import { formatTime } from "../../../../lib/format.ts";
import { useCopy, useLocale } from "../../../../lib/locale-context.tsx";
import { AUDIT_ACTION_LABEL, COMMAND_LABEL } from "../../../../messages/audit/message.ts";
import { INSIGHTS_MESSAGE } from "../../../../messages/insights/message.ts";
import { FLAG_LABEL, ROLE_LABEL } from "../../../../messages/labels/message.ts";
import { useAuditLog } from "../_hooks/use-audit.ts";

const ROWS_SHOWN = 40;
const DETAIL_KEYS: readonly string[] = [
	AUDIT_DETAIL.COMMAND,
	AUDIT_DETAIL.BOOKING_CODE,
	AUDIT_DETAIL.FLAG,
	AUDIT_DETAIL.REASON,
	AUDIT_DETAIL.QUEUED,
	AUDIT_DETAIL.ROLE,
];

type TAuditTableProps = {
	clinicId: string;
};

const DETAIL_SEPARATOR = ", ";

const detailText = (
	details: Readonly<Record<string, unknown>>,
	labels: Readonly<Record<string, string>>,
): string =>
	A.join(
		A.filterMap(DETAIL_KEYS, (key: string): string | undefined => {
			const value = details[key];
			if (G.isNullable(value)) {
				return undefined;
			}
			return labels[String(value)] ?? String(value);
		}),
		DETAIL_SEPARATOR,
	);

export const AuditTable: FC<TAuditTableProps> = (props): ReactElement => {
	const copy = useCopy(INSIGHTS_MESSAGE);
	const actions = useCopy(AUDIT_ACTION_LABEL);
	const roles = useCopy(ROLE_LABEL);
	const labels: Readonly<Record<string, string>> = {
		...(useCopy(COMMAND_LABEL) as Readonly<Record<string, string>>),
		...(roles as Readonly<Record<string, string>>),
		...(useCopy(FLAG_LABEL) as Readonly<Record<string, string>>),
	};
	const { locale } = useLocale();
	const audit = useAuditLog(props.clinicId);
	const actorOf = (entry: TAuditEntryView): string =>
		match(entry.actorType)
			.with(ACTOR_TYPE.PATIENT, (): string => copy.ACTOR_PATIENT)
			.with(ACTOR_TYPE.SYSTEM, (): string => copy.ACTOR_SYSTEM)
			.with(ACTOR_TYPE.STAFF, (): string =>
				G.isNullable(entry.actorRole)
					? (entry.actorName ?? "")
					: `${entry.actorName ?? ""} (${roles[entry.actorRole]})`,
			)
			.exhaustive();
	return (
		<Card>
			<CardHeader title={copy.AUDIT_TITLE} subtitle={copy.AUDIT_LEAD} />
			{audit.isPending ? <Skeleton lines={6} className="p-5" /> : null}
			{audit.isError ? <ErrorState error={audit.error} onRetry={(): void => void audit.refetch()} /> : null}
			<div className="max-h-[36rem] overflow-auto">
				<table className="w-full min-w-[36rem] text-left text-sm">
					<thead className="sticky top-0 bg-mist text-ink-muted">
						<tr>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_TIME}</th>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_ACTOR}</th>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_ACTION}</th>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_DETAIL}</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-line">
						{A.map(
							A.take(audit.data ?? [], ROWS_SHOWN),
							(entry: TAuditEntryView): ReactElement => (
								<tr key={entry.id}>
									<td className="tabular px-4 py-2 text-ink-muted">{formatTime(entry.at, locale)}</td>
									<td className="px-4 py-2">{actorOf(entry)}</td>
									<td className="px-4 py-2 font-semibold">
										{(actions as Readonly<Record<string, string>>)[entry.action] ?? entry.action}
									</td>
									<td className="px-4 py-2 text-ink-muted">{detailText(entry.details, labels)}</td>
								</tr>
							),
						)}
					</tbody>
				</table>
			</div>
		</Card>
	);
};
