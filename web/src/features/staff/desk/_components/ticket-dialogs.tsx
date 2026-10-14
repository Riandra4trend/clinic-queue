import {
	API_PATH,
	PRIORITY_FLAG,
	TICKET_ACTION_PATH,
	type TPriorityFlag,
	type TStaffRoomView,
	type TStaffTicketView,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { QRCodeSVG } from "qrcode.react";
import { type FC, type FormEvent, type ReactElement, useState } from "react";
import { match } from "ts-pattern";
import { BUTTON_TONE, Button } from "../../../../components/button.tsx";
import { Dialog } from "../../../../components/dialog.tsx";
import { SelectField, TextField } from "../../../../components/fields.tsx";
import { ErrorState, Skeleton } from "../../../../components/state-views.tsx";
import { useCopy } from "../../../../lib/locale-context.tsx";
import { DESK_MESSAGE } from "../../../../messages/desk/message.ts";
import { FLAG_LABEL } from "../../../../messages/labels/message.ts";
import { absoluteUrl, pageOf } from "../../../../shared/routes.ts";
import { useQueueAction } from "../../shared/use-staff-queue.ts";
import { useStatusLink } from "../_hooks/use-desk.ts";
import { TICKET_MENU, type TTicketMenu } from "./ticket-row.tsx";

const FLAGS: readonly TPriorityFlag[] = [
	PRIORITY_FLAG.ELDERLY,
	PRIORITY_FLAG.PREGNANT,
	PRIORITY_FLAG.DISABILITY,
	PRIORITY_FLAG.URGENT,
];
const QR_SIZE = 220;

export type TDialogState = { action: TTicketMenu; ticket: TStaffTicketView } | null;

type TTicketDialogsProps = {
	clinicId: string;
	rooms: readonly TStaffRoomView[];
	state: TDialogState;
	onClose: () => void;
};

type TStatusQrProps = {
	clinicId: string;
	ticket: TStaffTicketView;
};

const StatusQr: FC<TStatusQrProps> = (props): ReactElement => {
	const copy = useCopy(DESK_MESSAGE);
	const link = useStatusLink(props.clinicId, props.ticket.ticketId);
	if (link.isPending) {
		return <Skeleton lines={4} />;
	}
	return link.isError ? (
		<ErrorState error={link.error} compact={true} />
	) : (
		<div className="flex flex-col items-center gap-3 text-center">
			<QRCodeSVG value={absoluteUrl(pageOf.status(link.data.statusToken))} size={QR_SIZE} marginSize={2} />
			<p className="text-sm text-ink-muted">{copy.STATUS_QR_HINT}</p>
		</div>
	);
};

export const TicketDialogs: FC<TTicketDialogsProps> = (props): ReactElement | null => {
	const copy = useCopy(DESK_MESSAGE);
	const flagLabels = useCopy(FLAG_LABEL);
	const action = useQueueAction(props.clinicId);
	const [flag, setFlag] = useState<TPriorityFlag>(PRIORITY_FLAG.ELDERLY);
	const [reason, setReason] = useState("");
	const [room, setRoom] = useState("");
	if (props.state === null) {
		return null;
	}
	const { ticket } = props.state;
	const close = (): void => {
		setReason("");
		action.reset();
		props.onClose();
	};
	const send = (path: string, body: unknown): void => action.mutate({ path, body }, { onSuccess: close });
	const submit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		match(props.state?.action)
			.with(TICKET_MENU.FLAG, (): void =>
				send(API_PATH.ticketAction(props.clinicId, ticket.ticketId, TICKET_ACTION_PATH.FLAG), {
					flag,
					reason,
				}),
			)
			.with(TICKET_MENU.TRANSFER, (): void =>
				send(API_PATH.ticketAction(props.clinicId, ticket.ticketId, TICKET_ACTION_PATH.TRANSFER), {
					toRoomId: room,
					reason,
				}),
			)
			.with(TICKET_MENU.CANCEL, (): void =>
				send(API_PATH.ticketAction(props.clinicId, ticket.ticketId, TICKET_ACTION_PATH.CANCEL), { reason }),
			)
			.otherwise((): void => close());
	};
	const others = A.filter(
		props.rooms,
		(candidate: TStaffRoomView): boolean => candidate.roomId !== ticket.roomId,
	);
	const title = match(props.state.action)
		.with(TICKET_MENU.FLAG, (): string => copy.FLAG_DIALOG(ticket.number))
		.with(TICKET_MENU.TRANSFER, (): string => copy.TRANSFER_DIALOG(ticket.number))
		.with(TICKET_MENU.CANCEL, (): string => copy.CANCEL_DIALOG(ticket.number))
		.with(TICKET_MENU.STATUS_QR, (): string => copy.STATUS_QR_DIALOG(ticket.number))
		.exhaustive();
	return (
		<Dialog open={true} title={title} onClose={close}>
			{props.state.action === TICKET_MENU.STATUS_QR ? (
				<StatusQr clinicId={props.clinicId} ticket={ticket} />
			) : (
				<form className="space-y-4" onSubmit={submit}>
					{props.state.action === TICKET_MENU.FLAG ? (
						<>
							<p className="text-sm text-ink-muted">{copy.FLAG_EXPLAIN}</p>
							<SelectField
								label={copy.WALK_IN_PRIORITY}
								value={flag}
								onChange={(event): void => setFlag(event.target.value as TPriorityFlag)}
							>
								{A.map(
									FLAGS,
									(option: TPriorityFlag): ReactElement => (
										<option key={option} value={option}>
											{flagLabels[option]}
										</option>
									),
								)}
							</SelectField>
						</>
					) : null}
					{props.state.action === TICKET_MENU.TRANSFER ? (
						<SelectField
							label={copy.TRANSFER_TO}
							value={room}
							onChange={(event): void => setRoom(event.target.value)}
							required={true}
						>
							<option value="" disabled={true} />
							{A.map(
								others,
								(option: TStaffRoomView): ReactElement => (
									<option key={option.roomId} value={option.roomId}>
										{option.roomName}
									</option>
								),
							)}
						</SelectField>
					) : null}
					<TextField
						label={copy.REASON}
						value={reason}
						onChange={(event): void => setReason(event.target.value)}
						minLength={3}
						required={true}
					/>
					{action.isError ? <ErrorState error={action.error} compact={true} /> : null}
					<Button
						type="submit"
						tone={props.state.action === TICKET_MENU.CANCEL ? BUTTON_TONE.DANGER : BUTTON_TONE.PRIMARY}
						busy={action.isPending}
						className="w-full"
					>
						{title}
					</Button>
				</form>
			)}
		</Dialog>
	);
};
