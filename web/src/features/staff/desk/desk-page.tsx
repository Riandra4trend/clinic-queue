import type { TStaffRoomView, TStaffTicketView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { type FC, type ReactElement, useState } from "react";
import { match } from "ts-pattern";
import { ErrorState, Skeleton } from "../../../components/state-views.tsx";
import { Tabs } from "../../../components/tabs.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { DESK_MESSAGE } from "../../../messages/desk/message.ts";
import { useStaffSession } from "../layout/use-session.ts";
import { PageHeader, QueueStats } from "../shared/page-header.tsx";
import { useStaffQueue } from "../shared/use-staff-queue.ts";
import { AppointmentsTable } from "./_components/appointments-table.tsx";
import { CheckInQrCard } from "./_components/check-in-qr-card.tsx";
import { OutboxList } from "./_components/outbox-list.tsx";
import { RoomQueueCard } from "./_components/room-queue-card.tsx";
import { type TDialogState, TicketDialogs } from "./_components/ticket-dialogs.tsx";
import type { TTicketMenu } from "./_components/ticket-row.tsx";
import { WalkInForm } from "./_components/walk-in-form.tsx";

const DESK_TAB = {
	QUEUE: "queue",
	APPOINTMENTS: "appointments",
	OUTBOX: "outbox",
} as const;

const ROWS_PER_ROOM = 5;

export const DeskPage: FC = (): ReactElement => {
	const copy = useCopy(DESK_MESSAGE);
	const session = useStaffSession();
	const clinicId = session.clinic.id;
	const { query, stream } = useStaffQueue(clinicId);
	const [tab, setTab] = useState<string>(DESK_TAB.QUEUE);
	const [dialog, setDialog] = useState<TDialogState>(null);
	const view = query.data;
	const rooms = view?.rooms ?? [];
	const openDialog = (action: TTicketMenu, ticket: TStaffTicketView): void => setDialog({ action, ticket });
	return (
		<>
			<PageHeader title={copy.TITLE} serviceDate={view?.serviceDate} stream={stream} />
			{view === undefined ? null : <QueueStats counts={view.counts} />}
			<div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
				<section className="min-w-0">
					<Tabs
						label={copy.TITLE}
						active={tab}
						onChange={setTab}
						tabs={[
							{ id: DESK_TAB.QUEUE, label: copy.TAB_QUEUE, count: view?.counts.waiting },
							{ id: DESK_TAB.APPOINTMENTS, label: copy.TAB_APPOINTMENTS },
							{ id: DESK_TAB.OUTBOX, label: copy.TAB_OUTBOX },
						]}
					/>
					{query.isPending ? <Skeleton lines={8} /> : null}
					{query.isError ? (
						<ErrorState error={query.error} onRetry={(): void => void query.refetch()} />
					) : null}
					{view === undefined
						? null
						: match(tab)
								.with(DESK_TAB.APPOINTMENTS, (): ReactElement => <AppointmentsTable clinicId={clinicId} />)
								.with(
									DESK_TAB.OUTBOX,
									(): ReactElement => <OutboxList clinicId={clinicId} serviceDate={view.serviceDate} />,
								)
								.otherwise(
									(): ReactElement => (
										<div className="grid gap-4 xl:grid-cols-2">
											{A.map(
												rooms,
												(room: TStaffRoomView): ReactElement => (
													<RoomQueueCard
														key={room.roomId}
														room={room}
														shown={ROWS_PER_ROOM}
														onAction={openDialog}
													/>
												),
											)}
										</div>
									),
								)}
				</section>
				<aside className="space-y-6">
					<CheckInQrCard clinicId={clinicId} clinicSlug={session.clinic.slug} />
					<WalkInForm clinicId={clinicId} rooms={rooms} />
				</aside>
			</div>
			<TicketDialogs clinicId={clinicId} rooms={rooms} state={dialog} onClose={(): void => setDialog(null)} />
		</>
	);
};
