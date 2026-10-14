import type { TQueueCounts } from "@clinic-queue/contracts";
import type { FC, ReactElement, ReactNode } from "react";
import { LiveIndicator } from "../../../components/chrome.tsx";
import { BADGE_TONE, Stat } from "../../../components/surface.tsx";
import { formatServiceDate } from "../../../lib/format.ts";
import { useCopy, useLocale } from "../../../lib/locale-context.tsx";
import type { TStreamState } from "../../../lib/use-event-stream.ts";
import { STAFF_MESSAGE } from "../../../messages/staff/message.ts";

type TPageHeaderProps = {
	title: string;
	serviceDate?: string;
	stream?: TStreamState;
	action?: ReactNode;
};

export const PageHeader: FC<TPageHeaderProps> = (props): ReactElement => {
	const { locale } = useLocale();
	return (
		<div className="mb-6 flex flex-wrap items-end justify-between gap-4">
			<div>
				<h1 className="text-2xl font-bold text-ink">{props.title}</h1>
				{props.serviceDate === undefined ? null : (
					<p className="mt-0.5 text-ink-muted">{formatServiceDate(props.serviceDate, locale)}</p>
				)}
			</div>
			<div className="flex items-center gap-4">
				{props.stream === undefined ? null : <LiveIndicator state={props.stream} />}
				{props.action}
			</div>
		</div>
	);
};

type TQueueStatsProps = {
	counts: TQueueCounts;
};

export const QueueStats: FC<TQueueStatsProps> = (props): ReactElement => {
	const copy = useCopy(STAFF_MESSAGE);
	return (
		<div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
			<Stat label={copy.STAT_WAITING} value={props.counts.waiting} />
			<Stat label={copy.STAT_ACTIVE} value={props.counts.active} />
			<Stat label={copy.STAT_DONE} value={props.counts.done} />
			<Stat
				label={copy.STAT_NO_SHOW}
				value={props.counts.noShow}
				tone={props.counts.noShow > 0 ? BADGE_TONE.AMBER : BADGE_TONE.NEUTRAL}
			/>
		</div>
	);
};
