import type { TQueueEventView, TStaffRoomView, TStaffTicketView } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { TicketNumber } from "../../../../components/queue-bits.tsx";
import { ErrorState, Skeleton } from "../../../../components/state-views.tsx";
import { Card, CardHeader } from "../../../../components/surface.tsx";
import { formatTime } from "../../../../lib/format.ts";
import { useCopy, useLocale } from "../../../../lib/locale-context.tsx";
import { EVENT_LABEL } from "../../../../messages/audit/message.ts";
import { INSIGHTS_MESSAGE } from "../../../../messages/insights/message.ts";
import { STAFF_MESSAGE } from "../../../../messages/staff/message.ts";
import type { TReplay } from "../_hooks/use-audit.ts";
import { EventDetail } from "./event-detail.tsx";

const EVENTS_SHOWN = 14;
const TICKETS_SHOWN = 4;

type TReplayPanelProps = {
	replay: TReplay;
};

export const ReplayPanel: FC<TReplayPanelProps> = (props): ReactElement => {
	const copy = useCopy(INSIGHTS_MESSAGE);
	const staff = useCopy(STAFF_MESSAGE);
	const events = useCopy(EVENT_LABEL);
	const { locale } = useLocale();
	const view = props.replay.query.data;
	if (view === undefined) {
		return props.replay.query.isError ? (
			<ErrorState error={props.replay.query.error} />
		) : (
			<Skeleton lines={6} />
		);
	}
	const upTo = A.filter(view.events, (event: TQueueEventView): boolean => event.seq <= view.seq);
	const current = A.last(upTo);
	return (
		<Card>
			<CardHeader title={copy.REPLAY_TITLE} subtitle={copy.REPLAY_LEAD} />
			<div className="space-y-5 p-5">
				<div>
					<input
						type="range"
						min={1}
						max={Math.max(1, view.maxSeq)}
						value={view.seq}
						onChange={(event): void => props.replay.setSeq(Number(event.target.value))}
						className="w-full accent-[var(--color-teal)]"
						aria-label={copy.REPLAY_TITLE}
					/>
					<p className="tabular mt-1 text-sm font-semibold text-ink">
						{copy.REPLAY_AT(
							view.seq,
							view.maxSeq,
							G.isNullable(current) ? "" : formatTime(current.at, locale),
						)}
					</p>
				</div>
				<div className="grid grid-cols-4 gap-3 text-center">
					{A.map(
						[
							[staff.STAT_WAITING, view.queue.counts.waiting],
							[staff.STAT_ACTIVE, view.queue.counts.active],
							[staff.STAT_DONE, view.queue.counts.done],
							[staff.STAT_NO_SHOW, view.queue.counts.noShow],
						] as const,
						([label, value]): ReactElement => (
							<div key={label} className="rounded-md bg-mist px-2 py-2">
								<p className="tabular text-2xl font-bold">{value}</p>
								<p className="text-xs text-ink-muted">{label}</p>
							</div>
						),
					)}
				</div>
				<ul className="grid gap-2 sm:grid-cols-2">
					{A.map(
						view.queue.rooms,
						(room: TStaffRoomView): ReactElement => (
							<li key={room.roomId} className="rounded-md border border-line px-3 py-2">
								<p className="text-sm font-semibold">{room.roomName}</p>
								<p className="mt-1 flex flex-wrap gap-x-3 text-sm">
									{room.active === null ? null : (
										<TicketNumber
											value={room.active.number}
											className="text-ink underline decoration-coral decoration-2"
										/>
									)}
									{A.map(
										A.take(room.waiting, TICKETS_SHOWN),
										(ticket: TStaffTicketView): ReactElement => (
											<TicketNumber key={ticket.ticketId} value={ticket.number} className="text-ink-muted" />
										),
									)}
								</p>
							</li>
						),
					)}
				</ul>
				<ol className="max-h-80 divide-y divide-line overflow-y-auto rounded-md border border-line">
					{A.map(
						A.take(A.reverse(upTo), EVENTS_SHOWN),
						(event: TQueueEventView): ReactElement => (
							<li key={event.seq} className="flex items-baseline gap-3 px-3 py-2 text-sm">
								<span className="tabular w-12 shrink-0 text-ink-muted">{formatTime(event.at, locale)}</span>
								<span className="min-w-0 flex-1">
									<span className="font-semibold text-ink">{events[event.type]}</span>
									{event.ticketNumber === null ? null : (
										<span className="ticket-glyphs ml-2 font-bold">{event.ticketNumber}</span>
									)}
									{event.roomName === null ? null : (
										<span className="ml-2 text-ink-muted">{event.roomName}</span>
									)}
									<EventDetail event={event} />
								</span>
								<span className="shrink-0 text-xs text-ink-muted">{event.actorName ?? ""}</span>
							</li>
						),
					)}
				</ol>
			</div>
		</Card>
	);
};
