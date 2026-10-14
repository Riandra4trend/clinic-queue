import type { TNoShowInsightsView, TSlotTypeNoShowView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Card, CardHeader } from "../../../../components/surface.tsx";
import { formatPercent } from "../../../../lib/format.ts";
import { useCopy, useLocale } from "../../../../lib/locale-context.tsx";
import { INSIGHTS_MESSAGE } from "../../../../messages/insights/message.ts";
import { SLOT_TYPE_LABEL } from "../../../../messages/labels/message.ts";

const MIN_SCALE = 0.25;
const PERCENT = 100;

type TNoShowChartProps = {
	insights: TNoShowInsightsView;
};

export const NoShowChart: FC<TNoShowChartProps> = (props): ReactElement => {
	const copy = useCopy(INSIGHTS_MESSAGE);
	const slotTypes = useCopy(SLOT_TYPE_LABEL);
	const { locale } = useLocale();
	const insights = props.insights;
	const scale = Math.max(
		MIN_SCALE,
		A.reduce(insights.slotTypes, 0, (max: number, row: TSlotTypeNoShowView): number =>
			Math.max(max, row.shrunkRate, row.rawRate),
		),
	);
	const width = (rate: number): string => `${(rate / scale) * PERCENT}%`;
	return (
		<Card>
			<CardHeader
				title={copy.NO_SHOW_TITLE}
				subtitle={copy.NO_SHOW_LEAD(insights.windowDays, insights.totalBooked)}
			/>
			<div className="space-y-4 p-5">
				<ul className="space-y-3">
					{A.map(
						insights.slotTypes,
						(row: TSlotTypeNoShowView): ReactElement => (
							<li key={row.slotType} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3">
								<span className="text-sm font-semibold text-ink">{slotTypes[row.slotType]}</span>
								<div>
									<div
										className="relative h-7 rounded-sm bg-mist"
										title={`${slotTypes[row.slotType]}: ${formatPercent(row.shrunkRate, locale)}`}
									>
										<div
											className="absolute inset-y-1 left-0 rounded-r-[4px] bg-teal"
											style={{ width: width(row.shrunkRate) }}
										/>
										<div
											className="absolute inset-y-0 w-0.5 bg-ink"
											style={{ left: width(insights.clinicRate) }}
											aria-hidden={true}
										/>
									</div>
									<p className="mt-1 text-sm text-ink-muted">
										<span className="tabular font-bold text-ink">
											{formatPercent(row.shrunkRate, locale)}
										</span>{" "}
										{copy.RAW_RATE(formatPercent(row.rawRate, locale), row.noShows, row.booked)}
									</p>
								</div>
							</li>
						),
					)}
				</ul>
				<p className="flex items-center gap-2 text-sm text-ink-muted">
					<span className="inline-block h-4 w-0.5 bg-ink" aria-hidden={true} />
					{copy.CLINIC_RATE(formatPercent(insights.clinicRate, locale))}
				</p>
			</div>
		</Card>
	);
};
