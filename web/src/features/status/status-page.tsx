import { PATIENT_PHASE, type TPatientPhase } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { useParams } from "react-router";
import { match } from "ts-pattern";
import { LiveIndicator } from "../../components/chrome.tsx";
import { ICON, Icon } from "../../components/icon.tsx";
import { PatientShell } from "../../components/patient-shell.tsx";
import { ErrorState, Skeleton } from "../../components/state-views.tsx";
import { formatTime } from "../../lib/format.ts";
import { useCopy, useLocale } from "../../lib/locale-context.tsx";
import { COMMON_MESSAGE } from "../../messages/common/message.ts";
import { PATIENT_MESSAGE } from "../../messages/patient/message.ts";
import { PAGE_PARAM } from "../../shared/routes.ts";
import { BookedCard } from "./_components/booked-card.tsx";
import { StatusHero } from "./_components/status-hero.tsx";
import { WaitCard } from "./_components/wait-card.tsx";
import { usePatientStatus } from "./_hooks/use-patient-status.ts";

const IN_LINE: readonly TPatientPhase[] = [PATIENT_PHASE.WAITING, PATIENT_PHASE.MISSED];

export const StatusPage: FC = (): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	const common = useCopy(COMMON_MESSAGE);
	const { locale } = useLocale();
	const token = useParams()[PAGE_PARAM.TOKEN] ?? "";
	const status = usePatientStatus(token);
	const view = status.query.data;
	return (
		<PatientShell
			title={view?.clinicName ?? common.APP_NAME}
			subtitle={view === undefined ? undefined : copy.STATUS_UPDATED(formatTime(view.now, locale))}
			status={view === undefined ? null : <LiveIndicator state={status.stream} compact={true} />}
		>
			{status.query.isPending ? <Skeleton lines={6} className="rounded-xl bg-surface p-6" /> : null}
			{status.query.isError ? (
				<ErrorState error={status.query.error} onRetry={(): void => void status.query.refetch()} />
			) : null}
			{view === undefined
				? null
				: match(view.phase)
						.with(
							PATIENT_PHASE.BOOKED,
							(): ReactElement => (
								<BookedCard
									view={view}
									cancelling={status.cancel.isPending}
									cancelError={status.cancel.isError ? status.cancel.error : null}
									onCancel={(): void => status.cancel.mutate()}
								/>
							),
						)
						.otherwise(
							(): ReactElement => (
								<>
									<StatusHero view={view} />
									{A.includes(IN_LINE, view.phase) ? <WaitCard view={view} /> : null}
									{A.includes(IN_LINE, view.phase) ? (
										<p className="flex items-start gap-2 rounded-md bg-teal-soft p-3 text-sm font-medium text-ink">
											<Icon name={ICON.PHONE} className="mt-0.5 h-4 w-4 shrink-0" />
											{copy.STATUS_KEEP_OPEN}
										</p>
									) : null}
								</>
							),
						)}
			<p className="flex items-start gap-2 rounded-md border border-line bg-surface p-3 text-sm text-ink-muted">
				<Icon name={ICON.SHIELD} className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
				{copy.STATUS_PRIVACY}
			</p>
		</PatientShell>
	);
};
