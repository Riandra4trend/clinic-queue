import type { FC, ReactElement } from "react";
import { useCopy } from "../../../lib/locale-context.tsx";
import { INSIGHTS_MESSAGE } from "../../../messages/insights/message.ts";
import { useStaffSession } from "../layout/use-session.ts";
import { PageHeader } from "../shared/page-header.tsx";
import { AuditTable } from "./_components/audit-table.tsx";
import { ReplayPanel } from "./_components/replay-panel.tsx";
import { useReplay } from "./_hooks/use-audit.ts";

export const AuditPage: FC = (): ReactElement => {
	const copy = useCopy(INSIGHTS_MESSAGE);
	const session = useStaffSession();
	const replay = useReplay(session.clinic.id);
	return (
		<>
			<PageHeader title={copy.AUDIT_TITLE} serviceDate={replay.query.data?.queue.serviceDate} />
			<div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
				<ReplayPanel replay={replay} />
				<AuditTable clinicId={session.clinic.id} />
			</div>
		</>
	);
};
