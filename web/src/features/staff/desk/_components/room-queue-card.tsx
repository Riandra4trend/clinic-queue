import {
	ROOM_PHASE,
	type TRoomPhase,
	type TStaffRoomView,
	type TStaffTicketView,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { ICON, Icon } from "../../../../components/icon.tsx";
import { TicketNumber } from "../../../../components/queue-bits.tsx";
import { BADGE_TONE, Badge, Card, type TBadgeTone } from "../../../../components/surface.tsx";
import { useCopy } from "../../../../lib/locale-context.tsx";
import { DESK_MESSAGE } from "../../../../messages/desk/message.ts";
import { ROOM_PHASE_LABEL, TICKET_STATUS_LABEL } from "../../../../messages/labels/message.ts";
import { TicketRow, type TTicketMenu } from "./ticket-row.tsx";

type TRoomQueueCardProps = {
	room: TStaffRoomView;
	shown: number;
	onAction: (action: TTicketMenu, ticket: TStaffTicketView) => void;
};

const phaseTone = (phase: TRoomPhase): TBadgeTone =>
	match(phase)
		.with(ROOM_PHASE.OPEN, (): TBadgeTone => BADGE_TONE.TEAL)
		.with(ROOM_PHASE.NOT_STARTED, ROOM_PHASE.CLOSED, (): TBadgeTone => BADGE_TONE.AMBER)
		.exhaustive();

export const RoomQueueCard: FC<TRoomQueueCardProps> = (props): ReactElement => {
	const desk = useCopy(DESK_MESSAGE);
	const phases = useCopy(ROOM_PHASE_LABEL);
	const statuses = useCopy(TICKET_STATUS_LABEL);
	const room = props.room;
	const hidden = A.length(room.waiting) - props.shown;
	return (
		<Card className="flex flex-col">
			<header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
				<div className="min-w-0">
					<h3 className="text-base font-bold text-ink">
						{room.roomName} <span className="font-semibold text-ink-muted">({room.ticketPrefix})</span>
					</h3>
					<p className="truncate text-sm text-ink-muted">{room.doctorName ?? ""}</p>
				</div>
				<div className="flex shrink-0 flex-col items-end gap-1">
					<Badge tone={phaseTone(room.phase)}>
						{room.phase === ROOM_PHASE.OPEN ? null : <Icon name={ICON.CLOCK} className="h-3.5 w-3.5" />}
						{phases[room.phase]}
					</Badge>
					<span className="tabular text-xs font-semibold text-ink-muted">
						{desk.ROOM_WAITING(A.length(room.waiting))}
					</span>
				</div>
			</header>
			{room.active === null ? null : (
				<div className="flex items-center justify-between gap-3 border-b border-line bg-coral-soft/60 px-4 py-2.5">
					<div className="flex min-w-0 items-baseline gap-2">
						<span className="h-2.5 w-2.5 shrink-0 self-center rounded-full bg-coral" />
						<TicketNumber value={room.active.number} className="text-lg text-ink" />
						<span className="truncate font-semibold">{room.active.patientName}</span>
					</div>
					<Badge tone={BADGE_TONE.CORAL}>{statuses[room.active.status]}</Badge>
				</div>
			)}
			{room.phase === ROOM_PHASE.NOT_STARTED && !A.isEmpty(room.waiting) ? (
				<p className="flex items-center gap-2 border-b border-line bg-amber-soft px-4 py-2 text-sm font-medium text-amber-ink">
					<Icon name={ICON.ALERT} className="h-4 w-4 shrink-0" />
					{desk.ROOM_DOCTOR_LATE}
				</p>
			) : null}
			{A.isEmpty(room.waiting) ? (
				<p className="px-4 py-5 text-sm text-ink-muted">{desk.ROOM_EMPTY}</p>
			) : (
				<ul className="divide-y divide-line px-4">
					{A.map(
						A.take(room.waiting, props.shown),
						(ticket: TStaffTicketView): ReactElement => (
							<TicketRow key={ticket.ticketId} ticket={ticket} onAction={props.onAction} />
						),
					)}
				</ul>
			)}
			{hidden > 0 ? (
				<p className="tabular border-t border-line px-4 py-2 text-sm text-ink-muted">
					{desk.MORE_WAITING(hidden)}
				</p>
			) : null}
		</Card>
	);
};
