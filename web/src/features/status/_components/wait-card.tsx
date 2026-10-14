import { PATIENT_PHASE, ROOM_PHASE, type TPatientStatusView } from "@clinic-queue/contracts";
import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../components/icon.tsx";
import { WaitText } from "../../../components/queue-bits.tsx";
import { AmberNotice } from "../../../components/state-views.tsx";
import { Card } from "../../../components/surface.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { COMMON_MESSAGE } from "../../../messages/common/message.ts";
import { WAIT_BASIS_LABEL } from "../../../messages/labels/message.ts";
import { PATIENT_MESSAGE } from "../../../messages/patient/message.ts";

type TWaitCardProps = {
	view: TPatientStatusView;
};

export const WaitCard: FC<TWaitCardProps> = (props): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	const common = useCopy(COMMON_MESSAGE);
	const bases = useCopy(WAIT_BASIS_LABEL);
	const view = props.view;
	return (
		<div className="space-y-4">
			{view.phase === PATIENT_PHASE.MISSED ? (
				<AmberNotice icon={ICON.ALERT}>{copy.STATUS_MISSED}</AmberNotice>
			) : null}
			<Card className="grid grid-cols-2 divide-x divide-line">
				<div className="p-5">
					<p className="text-sm font-semibold text-ink-muted">{copy.STATUS_PLACE}</p>
					<p className="tabular mt-1 text-5xl font-extrabold text-ink">{view.position ?? ""}</p>
					<p className="mt-2 text-sm text-ink-muted">{common.PEOPLE_AHEAD(view.aheadCount ?? 0)}</p>
				</div>
				<div className="p-5">
					<p className="text-sm font-semibold text-ink-muted">{copy.STATUS_WAIT}</p>
					{view.wait === null ? (
						<p className="mt-2 inline-flex items-start gap-2 text-base font-semibold text-amber">
							<Icon name={ICON.CLOCK} className="mt-0.5 h-5 w-5 shrink-0" />
							{copy.STATUS_WAIT_PENDING}
						</p>
					) : (
						<p className="mt-2 text-2xl font-extrabold leading-tight text-ink">
							<WaitText wait={view.wait} />
						</p>
					)}
				</div>
			</Card>
			{view.roomPhase === ROOM_PHASE.NOT_STARTED ? (
				<AmberNotice icon={ICON.CLOCK}>{copy.STATUS_NOT_STARTED}</AmberNotice>
			) : null}
			{view.wait === null ? null : (
				<p className="flex items-start gap-2 text-sm text-ink-muted">
					<Icon name={ICON.CHART} className="mt-0.5 h-4 w-4 shrink-0" />
					{copy.STATUS_WAIT_NOTE(bases[view.wait.basis], view.wait.sampleSize)}
				</p>
			)}
		</div>
	);
};
