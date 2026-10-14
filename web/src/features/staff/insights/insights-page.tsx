import type { TNoShowInsightsView, TWaitInsightsView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match, P } from "ts-pattern";
import { ICON } from "../../../components/icon.tsx";
import { EmptyState, ErrorState, Skeleton } from "../../../components/state-views.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { INSIGHTS_MESSAGE } from "../../../messages/insights/message.ts";
import { useStaffSession } from "../layout/use-session.ts";
import { PageHeader } from "../shared/page-header.tsx";
import { DurationChart } from "./_components/duration-chart.tsx";
import { NoShowChart } from "./_components/no-show-chart.tsx";
import { OverbookingTable } from "./_components/overbooking-table.tsx";
import { useNoShowInsights, useWaitInsights } from "./_hooks/use-insights.ts";

export const InsightsPage: FC = (): ReactElement => {
	const copy = useCopy(INSIGHTS_MESSAGE);
	const session = useStaffSession();
	const noShow = useNoShowInsights(session.clinic.id);
	const wait = useWaitInsights(session.clinic.id);
	const noShowPanel = match(noShow.data)
		.with(P.nullish, (): null => null)
		.when(
			(data: TNoShowInsightsView): boolean => A.isEmpty(data.slotTypes),
			(): ReactElement => <EmptyState icon={ICON.CHART} title={copy.EMPTY} />,
		)
		.otherwise((data: TNoShowInsightsView): ReactElement => <NoShowChart insights={data} />);
	const waitPanel = match(wait.data)
		.with(P.nullish, (): null => null)
		.when(
			(data: TWaitInsightsView): boolean => A.isEmpty(data.doctors),
			(): ReactElement => <EmptyState icon={ICON.CLOCK} title={copy.EMPTY} />,
		)
		.otherwise((data: TWaitInsightsView): ReactElement => <DurationChart insights={data} />);
	return (
		<>
			<PageHeader title={copy.TITLE} />
			<p className="-mt-3 mb-6 max-w-3xl text-ink-muted">{copy.LEAD}</p>
			{noShow.isPending || wait.isPending ? <Skeleton lines={8} /> : null}
			{noShow.isError ? (
				<ErrorState error={noShow.error} onRetry={(): void => void noShow.refetch()} />
			) : null}
			{wait.isError ? <ErrorState error={wait.error} onRetry={(): void => void wait.refetch()} /> : null}
			<div className="grid gap-6 xl:grid-cols-2">
				{noShowPanel}
				{waitPanel}
			</div>
			<div className="mt-6">
				{noShow.data === undefined ? null : <OverbookingTable insights={noShow.data} />}
			</div>
		</>
	);
};
