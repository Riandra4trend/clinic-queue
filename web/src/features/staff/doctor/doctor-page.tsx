import type { TStaffRoomView, TStaffTicketView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { type FC, type ReactElement, useState } from "react";
import { SelectField } from "../../../components/fields.tsx";
import { ICON, Icon } from "../../../components/icon.tsx";
import { EmptyState, ErrorState, Skeleton } from "../../../components/state-views.tsx";
import { Card, CardHeader } from "../../../components/surface.tsx";
import { formatDecimal } from "../../../lib/format.ts";
import { useCopy, useLocale } from "../../../lib/locale-context.tsx";
import { DESK_MESSAGE } from "../../../messages/desk/message.ts";
import { STAFF_MESSAGE } from "../../../messages/staff/message.ts";
import { type TDialogState, TicketDialogs } from "../desk/_components/ticket-dialogs.tsx";
import { TICKET_MENU, TicketRow } from "../desk/_components/ticket-row.tsx";
import { useStaffSession } from "../layout/use-session.ts";
import { PageHeader } from "../shared/page-header.tsx";
import { useStaffQueue } from "../shared/use-staff-queue.ts";
import { CurrentPatient } from "./_components/current-patient.tsx";
import { useDoctorRoom } from "./_hooks/use-doctor-room.ts";

const NEXT_SHOWN = 8;

export const DoctorPage: FC = (): ReactElement => {
	const copy = useCopy(STAFF_MESSAGE);
	const desk = useCopy(DESK_MESSAGE);
	const { locale } = useLocale();
	const session = useStaffSession();
	const { query, stream } = useStaffQueue(session.clinic.id);
	const doctor = useDoctorRoom(session, query.data);
	const [dialog, setDialog] = useState<TDialogState>(null);
	const room = doctor.room;
	const roomPicker = (
		<SelectField
			label={copy.DOCTOR_ROOM}
			value={room?.roomId ?? ""}
			onChange={(event): void => doctor.selectRoom(event.target.value)}
			className="h-10 min-w-56"
		>
			{A.map(
				doctor.rooms,
				(option: TStaffRoomView): ReactElement => (
					<option key={option.roomId} value={option.roomId}>
						{option.doctorName === null ? option.roomName : `${option.roomName}, ${option.doctorName}`}
					</option>
				),
			)}
		</SelectField>
	);
	return (
		<>
			<PageHeader
				title={copy.DOCTOR_TITLE}
				serviceDate={query.data?.serviceDate}
				stream={stream}
				action={roomPicker}
			/>
			{query.isPending ? <Skeleton lines={8} /> : null}
			{query.isError ? <ErrorState error={query.error} onRetry={(): void => void query.refetch()} /> : null}
			{room === null || query.data === undefined ? null : (
				<div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
					<div className="space-y-4">
						{doctor.mutation.isError ? <ErrorState error={doctor.mutation.error} compact={true} /> : null}
						<CurrentPatient
							room={room}
							now={query.data.now}
							busy={doctor.mutation.isPending}
							onRoomAction={doctor.roomAction}
							onTicketAction={doctor.ticketAction}
							onTransfer={(): void => {
								if (room.active !== null) {
									setDialog({ action: TICKET_MENU.TRANSFER, ticket: room.active });
								}
							}}
						/>
						<Card className="flex flex-wrap items-center justify-between gap-4 p-5">
							<div>
								<p className="text-sm font-semibold text-ink-muted">{copy.DOCTOR_MODEL}</p>
								<p className="mt-1 text-lg font-semibold text-ink">
									{copy.DOCTOR_MODEL_VALUE(
										formatDecimal(room.durationModel.p50Minutes, locale),
										formatDecimal(room.durationModel.p90Minutes, locale),
									)}
								</p>
							</div>
							<p className="inline-flex items-center gap-2 font-semibold text-teal-strong">
								<Icon name={ICON.CHECK} />
								{copy.DOCTOR_SERVED(room.servedCount)}
							</p>
						</Card>
					</div>
					<Card>
						<CardHeader title={copy.DOCTOR_NEXT_LINE} subtitle={desk.ROOM_WAITING(A.length(room.waiting))} />
						{A.isEmpty(room.waiting) ? (
							<div className="p-4">
								<EmptyState icon={ICON.USER} title={desk.ROOM_EMPTY} />
							</div>
						) : (
							<ul className="divide-y divide-line px-4">
								{A.map(
									A.take(room.waiting, NEXT_SHOWN),
									(ticket: TStaffTicketView): ReactElement => (
										<TicketRow key={ticket.ticketId} ticket={ticket} />
									),
								)}
							</ul>
						)}
					</Card>
				</div>
			)}
			<TicketDialogs
				clinicId={session.clinic.id}
				rooms={doctor.rooms}
				state={dialog}
				onClose={(): void => setDialog(null)}
			/>
		</>
	);
};
