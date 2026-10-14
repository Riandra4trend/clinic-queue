import type { TDoctorDurationView, TWaitInsightsView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Card, CardHeader } from "../../../../components/surface.tsx";
import { formatDecimal } from "../../../../lib/format.ts";
import { useCopy, useLocale } from "../../../../lib/locale-context.tsx";
import { INSIGHTS_MESSAGE } from "../../../../messages/insights/message.ts";

const PERCENT = 100;
const AXIS_PAD = 1.1;
const ROLLING_DAYS = 14;

type TDurationChartProps = {
	insights: TWaitInsightsView;
};

export const DurationChart: FC<TDurationChartProps> = (props): ReactElement => {
	const copy = useCopy(INSIGHTS_MESSAGE);
	const { locale } = useLocale();
	const max =
		A.reduce(props.insights.doctors, 1, (top: number, row: TDoctorDurationView): number =>
			Math.max(top, row.p90Minutes),
		) * AXIS_PAD;
	const at = (minutes: number): string => `${(minutes / max) * PERCENT}%`;
	return (
		<Card>
			<CardHeader title={copy.WAIT_TITLE} subtitle={copy.WAIT_LEAD(ROLLING_DAYS)} />
			<ul className="space-y-4 p-5">
				{A.map(props.insights.doctors, (row: TDoctorDurationView): ReactElement => {
					const summary = copy.WAIT_ROW(
						formatDecimal(row.p50Minutes, locale),
						formatDecimal(row.p90Minutes, locale),
						row.sampleSize,
					);
					return (
						<li key={row.doctorId}>
							<p className="font-semibold text-ink">{row.doctorName}</p>
							<p className="tabular text-sm text-ink-muted">{summary}</p>
							<div className="relative mt-2 h-5 rounded-full bg-mist" title={summary}>
								<div
									className="absolute inset-y-1 rounded-full bg-teal-soft ring-1 ring-teal"
									style={{
										left: at(row.p50Minutes),
										width: `calc(${at(row.p90Minutes)} - ${at(row.p50Minutes)})`,
									}}
								/>
								<div
									className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-teal"
									style={{ left: at(row.p50Minutes) }}
								/>
								<div
									className="absolute top-1/2 h-4 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-strong"
									style={{ left: at(row.p90Minutes) }}
								/>
							</div>
						</li>
					);
				})}
			</ul>
		</Card>
	);
};
