import { ROOM_PHASE, type TFlagView, TICKET_STATUS, type TStaffRoomView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { BUTTON_SIZE, BUTTON_TONE, Button } from "../../../../components/button.tsx";
import { ICON, Icon } from "../../../../components/icon.tsx";
import { TicketNumber } from "../../../../components/queue-bits.tsx";
import { AmberNotice, EmptyState } from "../../../../components/state-views.tsx";
import { BADGE_TONE, Badge, Card } from "../../../../components/surface.tsx";
import { minutesSince } from "../../../../lib/format.ts";
import { useCopy } from "../../../../lib/locale-context.tsx";
import { DESK_MESSAGE } from "../../../../messages/desk/message.ts";
import { FLAG_LABEL, ORDER_BASIS_LABEL, TICKET_STATUS_LABEL } from "../../../../messages/labels/message.ts";
import { STAFF_MESSAGE } from "../../../../messages/staff/message.ts";
import { DOCTOR_ACTION } from "../_hooks/use-doctor-room.ts";

type TCurrentPatientProps = {
	room: TStaffRoomView;
	now: number;
	busy: boolean;
	onRoomAction: (action: string) => void;
	onTicketAction: (ticketId: string, action: string) => void;
	onTransfer: () => void;
};

export const CurrentPatient: FC<TCurrentPatientProps> = (props): ReactElement => {
	const copy = useCopy(STAFF_MESSAGE);
	const desk = useCopy(DESK_MESSAGE);
	const statuses = useCopy(TICKET_STATUS_LABEL);
	const basis = useCopy(ORDER_BASIS_LABEL);
	const flags = useCopy(FLAG_LABEL);
	const room = props.room;
	const active = room.active;
	if (room.phase !== ROOM_PHASE.OPEN) {
		return (
			<Card className="space-y-5 p-6">
				<AmberNotice icon={ICON.ALERT}>{copy.DOCTOR_NOT_OPEN}</AmberNotice>
				<Button
					size={BUTTON_SIZE.XL}
					busy={props.busy}
					onClick={(): void => props.onRoomAction(DOCTOR_ACTION.OPEN)}
				>
					{copy.DOCTOR_OPEN}
				</Button>
			</Card>
		);
	}
	if (active === null) {
		return (
			<Card className="space-y-5 p-6">
				<EmptyState icon={ICON.USER} title={copy.DOCTOR_EMPTY} body={copy.DOCTOR_EMPTY_HINT} />
				<div className="flex flex-wrap gap-3">
					<Button
						size={BUTTON_SIZE.XL}
						className="flex-1"
						busy={props.busy}
						disabled={A.isEmpty(room.waiting)}
						onClick={(): void => props.onRoomAction(DOCTOR_ACTION.CALL_NEXT)}
					>
						{copy.DOCTOR_CALL_NEXT}
					</Button>
					<Button
						size={BUTTON_SIZE.XL}
						tone={BUTTON_TONE.SECONDARY}
						onClick={(): void => props.onRoomAction(DOCTOR_ACTION.CLOSE)}
					>
						{copy.DOCTOR_CLOSE}
					</Button>
				</div>
			</Card>
		);
	}
	const called = active.status === TICKET_STATUS.CALLED;
	const since = minutesSince((called ? active.calledAt : active.startedAt) ?? props.now, props.now);
	return (
		<Card className="overflow-hidden">
			<div className={`border-l-[10px] p-6 ${called ? "border-coral" : "border-teal"}`}>
				<div className="flex flex-wrap items-start justify-between gap-4">
					<div>
						<p className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
							{copy.DOCTOR_CURRENT}
						</p>
						<TicketNumber value={active.number} className="mt-1 block text-7xl text-ink" />
						<p className="mt-2 text-2xl font-bold text-ink">{active.patientName}</p>
						<div className="mt-3 flex flex-wrap gap-2">
							<Badge tone={called ? BADGE_TONE.CORAL : BADGE_TONE.TEAL}>{statuses[active.status]}</Badge>
							<Badge>{basis[active.orderBasis]}</Badge>
							{A.map(
								active.flags,
								(flag: TFlagView): ReactElement => (
									<Badge key={flag.flag} tone={BADGE_TONE.TEAL}>
										<Icon name={ICON.STAR} className="h-3.5 w-3.5" />
										{desk.FLAGGED(flags[flag.flag], flag.offsetMinutes)}
									</Badge>
								),
							)}
						</div>
					</div>
					<div className="text-right text-ink-muted">
						<p className="tabular inline-flex items-center gap-1.5 text-lg font-semibold text-ink">
							<Icon name={ICON.CLOCK} />
							{called ? copy.DOCTOR_CALLED_AGO(since) : copy.DOCTOR_IN_SERVICE_FOR(since)}
						</p>
						{active.recalls > 0 ? (
							<p className="mt-1 text-sm">{copy.DOCTOR_RECALLS(active.recalls)}</p>
						) : null}
					</div>
				</div>
				<div className="mt-6 grid gap-3 sm:grid-cols-2">
					<Button
						size={BUTTON_SIZE.XL}
						busy={props.busy}
						onClick={(): void => props.onRoomAction(DOCTOR_ACTION.FINISH_AND_NEXT)}
					>
						{copy.DOCTOR_FINISH_AND_NEXT}
					</Button>
					{called ? (
						<Button
							size={BUTTON_SIZE.XL}
							tone={BUTTON_TONE.SECONDARY}
							onClick={(): void => props.onTicketAction(active.ticketId, DOCTOR_ACTION.START)}
						>
							{copy.DOCTOR_START}
						</Button>
					) : (
						<Button
							size={BUTTON_SIZE.XL}
							tone={BUTTON_TONE.SECONDARY}
							onClick={(): void => props.onTicketAction(active.ticketId, DOCTOR_ACTION.FINISH)}
						>
							{copy.DOCTOR_FINISH}
						</Button>
					)}
				</div>
				<div className="mt-3 flex flex-wrap gap-2">
					{called ? (
						<>
							<Button
								tone={BUTTON_TONE.SECONDARY}
								onClick={(): void => props.onTicketAction(active.ticketId, DOCTOR_ACTION.RECALL)}
							>
								<Icon name={ICON.VOLUME} />
								{copy.DOCTOR_RECALL}
							</Button>
							<Button
								tone={BUTTON_TONE.SECONDARY}
								onClick={(): void => props.onTicketAction(active.ticketId, DOCTOR_ACTION.SKIP)}
							>
								{copy.DOCTOR_SKIP}
							</Button>
							<Button
								tone={BUTTON_TONE.DANGER}
								onClick={(): void => props.onTicketAction(active.ticketId, DOCTOR_ACTION.NO_SHOW)}
							>
								{copy.DOCTOR_NO_SHOW}
							</Button>
						</>
					) : null}
					<Button tone={BUTTON_TONE.GHOST} onClick={props.onTransfer}>
						<Icon name={ICON.DOOR} />
						{copy.DOCTOR_TRANSFER}
					</Button>
				</div>
			</div>
		</Card>
	);
};
