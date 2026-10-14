import type { TDisplayCall, TDisplayRoom } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../components/icon.tsx";
import { TicketNumber } from "../../../components/queue-bits.tsx";
import { formatTime } from "../../../lib/format.ts";
import { useCopy, useLocale } from "../../../lib/locale-context.tsx";
import { DISPLAY_MESSAGE } from "../../../messages/display/message.ts";

type TSpotlightProps = {
	calls: readonly TDisplayCall[];
	rooms: readonly TDisplayRoom[];
	highlightSeq: number | null;
};

const EARLIER_SHOWN = 4;

const initialsFor = (rooms: readonly TDisplayRoom[], call: TDisplayCall): string | null =>
	A.find(rooms, (room: TDisplayRoom): boolean => room.current?.number === call.number)?.current?.initials ??
	null;

export const Spotlight: FC<TSpotlightProps> = (props): ReactElement => {
	const copy = useCopy(DISPLAY_MESSAGE);
	const { locale } = useLocale();
	const latest = A.head(props.calls);
	const earlier = A.take(A.drop(props.calls, 1), EARLIER_SHOWN);
	if (G.isNullable(latest)) {
		return (
			<section className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-xl bg-tv-card text-tv-muted">
				<Icon name={ICON.CLOCK} className="h-14 w-14" />
				<p className="mt-4 text-tv-2xl font-semibold">{copy.NO_CALLS}</p>
			</section>
		);
	}
	const initials = initialsFor(props.rooms, latest);
	return (
		<section className="flex min-h-0 flex-col gap-5">
			<div
				className={`flex min-h-0 flex-1 flex-col justify-center rounded-xl border-[10px] border-coral bg-surface px-10 py-6 text-ink ${props.highlightSeq === latest.seq ? "animate-call" : ""}`}
				aria-live="assertive"
			>
				<p className="text-tv-2xl font-bold uppercase tracking-wide">
					{latest.recall ? copy.RECALL : copy.NOW_CALLING}
				</p>
				<TicketNumber value={latest.number} className="mt-2 whitespace-nowrap text-tv-5xl" />
				<div className="mt-3 flex items-baseline gap-5">
					<p className="text-tv-4xl font-extrabold leading-tight">{latest.roomName}</p>
					{initials === null ? null : <p className="text-tv-2xl font-semibold text-ink">{initials}</p>}
				</div>
			</div>
			<div>
				<p className="mb-3 text-tv-lg font-semibold text-tv-muted">{copy.RECENT}</p>
				<ul className="grid grid-cols-4 gap-3">
					{A.map(
						earlier,
						(call: TDisplayCall): ReactElement => (
							<li key={call.seq} className="rounded-lg bg-tv-card px-4 py-3">
								<TicketNumber value={call.number} className="whitespace-nowrap text-tv-2xl text-tv-text" />
								<p className="mt-1 text-tv-md text-tv-muted">
									{call.roomName} <span className="tabular">{formatTime(call.at, locale)}</span>
								</p>
							</li>
						),
					)}
				</ul>
			</div>
		</section>
	);
};
