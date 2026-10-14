import type { TNoShowInsightsView, TOverbookingView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../../components/icon.tsx";
import { BADGE_TONE, Badge, Card, CardHeader } from "../../../../components/surface.tsx";
import { formatDecimal, formatPercent, formatShortDay } from "../../../../lib/format.ts";
import { useCopy, useLocale } from "../../../../lib/locale-context.tsx";
import { INSIGHTS_MESSAGE } from "../../../../messages/insights/message.ts";
import { SLOT_TYPE_LABEL } from "../../../../messages/labels/message.ts";

const ROWS_SHOWN = 12;

type TOverbookingTableProps = {
	insights: TNoShowInsightsView;
};

export const OverbookingTable: FC<TOverbookingTableProps> = (props): ReactElement => {
	const copy = useCopy(INSIGHTS_MESSAGE);
	const slotTypes = useCopy(SLOT_TYPE_LABEL);
	const { locale } = useLocale();
	const policy = props.insights.policy;
	return (
		<Card>
			<CardHeader
				title={copy.OVERBOOK_TITLE}
				subtitle={copy.OVERBOOK_LEAD(formatPercent(policy.criticalRatio, locale), policy.maxExtra)}
			/>
			<div className="overflow-x-auto">
				<table className="w-full min-w-[46rem] text-left text-sm">
					<thead className="bg-mist text-ink-muted">
						<tr>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_SESSION}</th>
							<th className="px-4 py-2.5 text-right font-semibold">{copy.COLUMN_CAPACITY}</th>
							<th className="px-4 py-2.5 text-right font-semibold">{copy.COLUMN_BOOKED}</th>
							<th className="px-4 py-2.5 text-right font-semibold">{copy.COLUMN_RATE}</th>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_ADVICE}</th>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_RISK}</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-line">
						{A.map(
							A.take(props.insights.sessions, ROWS_SHOWN),
							(session: TOverbookingView): ReactElement => (
								<tr key={`${session.scheduleId}-${session.date}`}>
									<td className="px-4 py-2.5">
										<p className="font-semibold text-ink">
											{formatShortDay(session.date, locale)}, {session.startTime} - {session.endTime}
										</p>
										<p className="text-xs text-ink-muted">
											{session.doctorName}, {slotTypes[session.slotType]}
										</p>
									</td>
									<td className="tabular px-4 py-2.5 text-right">{session.capacity}</td>
									<td className="tabular px-4 py-2.5 text-right">{session.booked}</td>
									<td className="tabular px-4 py-2.5 text-right">
										{formatPercent(session.noShowRate, locale)}
									</td>
									<td className="px-4 py-2.5">
										{session.recommendedExtra === 0 ? (
											<span className="text-ink-muted">{copy.ADVICE_NONE}</span>
										) : (
											<Badge tone={BADGE_TONE.TEAL}>
												<Icon name={ICON.CALENDAR} className="h-3.5 w-3.5" />
												{copy.ADVICE_EXTRA(
													session.recommendedExtra,
													session.capacity + session.recommendedExtra,
												)}
											</Badge>
										)}
									</td>
									<td className="tabular px-4 py-2.5 text-ink-muted">
										{copy.RISK_VALUE(
											formatPercent(session.overflowProbability, locale),
											formatDecimal(session.expectedOverflow, locale, 2),
										)}
									</td>
								</tr>
							),
						)}
					</tbody>
				</table>
			</div>
		</Card>
	);
};
