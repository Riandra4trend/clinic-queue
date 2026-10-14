import { ROOM_PHASE, type TDisplayRoom, type TDisplayTicket, TICKET_STATUS } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { ICON, Icon } from "../../../components/icon.tsx";
import { TicketNumber } from "../../../components/queue-bits.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { DISPLAY_MESSAGE } from "../../../messages/display/message.ts";

type TRoomRowProps = {
	room: TDisplayRoom;
	highlighted: boolean;
};

type TCurrentCellProps = {
	room: TDisplayRoom;
};

const NEXT_SHOWN = 2;

const CurrentCell: FC<TCurrentCellProps> = (props): ReactElement => {
	const copy = useCopy(DISPLAY_MESSAGE);
	const room = props.room;
	return match(room.phase)
		.with(
			ROOM_PHASE.NOT_STARTED,
			ROOM_PHASE.CLOSED,
			(phase): ReactElement => (
				<div className="inline-flex items-center gap-2 rounded-md bg-surface px-3 py-2 text-ink">
					<Icon name={ICON.CLOCK} className="h-6 w-6 shrink-0 text-amber" />
					<span className="whitespace-nowrap text-tv-md font-bold">
						{phase === ROOM_PHASE.NOT_STARTED ? copy.NOT_STARTED : copy.CLOSED}
					</span>
				</div>
			),
		)
		.with(
			ROOM_PHASE.OPEN,
			(): ReactElement =>
				room.current === null ? (
					<span className="text-tv-md font-semibold text-tv-muted">
						{room.waitingCount > 0 ? copy.CALLING_SOON : copy.NOBODY_WAITING}
					</span>
				) : (
					<div className="leading-none">
						<TicketNumber
							value={room.current.number}
							className="whitespace-nowrap text-tv-3xl text-tv-text"
						/>
						<p className="mt-1 text-tv-xs font-semibold text-tv-muted">
							{room.current.status === TICKET_STATUS.CALLED ? copy.NOW_CALLING : copy.WITH_DOCTOR}
						</p>
					</div>
				),
		)
		.exhaustive();
};

export const RoomRow: FC<TRoomRowProps> = (props): ReactElement => {
	const copy = useCopy(DISPLAY_MESSAGE);
	const room = props.room;
	return (
		<li
			className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-lg bg-tv-card px-5 py-2.5 ${props.highlighted ? "ring-4 ring-coral" : ""}`}
		>
			<div className="min-w-0">
				<p className="text-tv-xl font-extrabold leading-tight text-tv-text">{room.roomName}</p>
				<p className="truncate text-tv-sm text-tv-muted">{room.doctorName ?? ""}</p>
			</div>
			<div className="text-right">
				<CurrentCell room={room} />
			</div>
			<div className="col-span-2 mt-1.5 flex min-w-0 items-baseline gap-x-4 border-t border-tv-bg pt-1.5">
				<p className="shrink-0 text-tv-xs font-semibold uppercase tracking-wide text-tv-muted">{copy.NEXT}</p>
				<p className="flex min-w-0 flex-1 flex-wrap gap-x-4 overflow-hidden">
					{A.map(
						A.take(room.next, NEXT_SHOWN),
						(ticket: TDisplayTicket): ReactElement => (
							<span key={ticket.number} className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
								<TicketNumber value={ticket.number} className="text-tv-xl text-tv-text" />
								<span className="text-tv-sm text-tv-muted">{ticket.initials}</span>
							</span>
						),
					)}
				</p>
				<span className="tabular shrink-0 rounded-full bg-tv-bg px-2.5 py-0.5 text-tv-xs font-semibold text-tv-muted">
					{copy.WAITING_COUNT(room.waitingCount)}
				</span>
			</div>
		</li>
	);
};
