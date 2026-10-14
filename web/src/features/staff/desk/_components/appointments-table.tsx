import { APPOINTMENT_STATUS, type TAppointmentStatus, type TAppointmentView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { match } from "ts-pattern";
import { BUTTON_SIZE, BUTTON_TONE, Button } from "../../../../components/button.tsx";
import { ICON } from "../../../../components/icon.tsx";
import { EmptyState, ErrorState, Skeleton } from "../../../../components/state-views.tsx";
import { BADGE_TONE, Badge, type TBadgeTone } from "../../../../components/surface.tsx";
import { formatTime } from "../../../../lib/format.ts";
import { useCopy, useLocale } from "../../../../lib/locale-context.tsx";
import { DESK_MESSAGE } from "../../../../messages/desk/message.ts";
import { APPOINTMENT_STATUS_LABEL, SLOT_TYPE_LABEL } from "../../../../messages/labels/message.ts";
import { useAppointments, useCheckInAppointment } from "../_hooks/use-desk.ts";

const statusTone = (status: TAppointmentStatus): TBadgeTone =>
	match(status)
		.with(APPOINTMENT_STATUS.BOOKED, (): TBadgeTone => BADGE_TONE.NEUTRAL)
		.with(APPOINTMENT_STATUS.CHECKED_IN, APPOINTMENT_STATUS.COMPLETED, (): TBadgeTone => BADGE_TONE.TEAL)
		.with(APPOINTMENT_STATUS.NO_SHOW, (): TBadgeTone => BADGE_TONE.AMBER)
		.with(APPOINTMENT_STATUS.CANCELLED, (): TBadgeTone => BADGE_TONE.DANGER)
		.exhaustive();

type TAppointmentsTableProps = {
	clinicId: string;
};

export const AppointmentsTable: FC<TAppointmentsTableProps> = (props): ReactElement => {
	const copy = useCopy(DESK_MESSAGE);
	const statuses = useCopy(APPOINTMENT_STATUS_LABEL);
	const slotTypes = useCopy(SLOT_TYPE_LABEL);
	const { locale } = useLocale();
	const appointments = useAppointments(props.clinicId);
	const checkIn = useCheckInAppointment(props.clinicId);
	if (appointments.isPending) {
		return <Skeleton lines={6} className="p-5" />;
	}
	if (appointments.isError) {
		return <ErrorState error={appointments.error} onRetry={(): void => void appointments.refetch()} />;
	}
	if (A.isEmpty(appointments.data)) {
		return <EmptyState icon={ICON.CALENDAR} title={copy.APPOINTMENTS_EMPTY} />;
	}
	return (
		<div className="space-y-3">
			{checkIn.isError ? <ErrorState error={checkIn.error} compact={true} /> : null}
			<div className="overflow-x-auto rounded-lg border border-line bg-surface">
				<table className="w-full min-w-[40rem] text-left text-sm">
					<thead className="bg-mist text-ink-muted">
						<tr>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_TIME}</th>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_PATIENT}</th>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_DOCTOR}</th>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_STATUS}</th>
							<th className="px-4 py-2.5 font-semibold">{copy.COLUMN_TICKET}</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-line">
						{A.map(
							appointments.data,
							(appointment: TAppointmentView): ReactElement => (
								<tr key={appointment.id}>
									<td className="tabular px-4 py-2.5 font-semibold">
										{formatTime(appointment.slotAt, locale)}
									</td>
									<td className="px-4 py-2.5">
										<p className="font-semibold text-ink">{appointment.patientName}</p>
										<p className="text-xs text-ink-muted">
											{appointment.bookingCode}, {appointment.phoneMasked}
										</p>
									</td>
									<td className="px-4 py-2.5">
										<p>{appointment.doctorName}</p>
										<p className="text-xs text-ink-muted">
											{appointment.roomName}, {slotTypes[appointment.slotType]}
										</p>
									</td>
									<td className="px-4 py-2.5">
										<Badge tone={statusTone(appointment.status)}>{statuses[appointment.status]}</Badge>
									</td>
									<td className="px-4 py-2.5">
										{appointment.status === APPOINTMENT_STATUS.BOOKED ? (
											<Button
												size={BUTTON_SIZE.SM}
												tone={BUTTON_TONE.SECONDARY}
												busy={checkIn.isPending && checkIn.variables === appointment.id}
												onClick={(): void => checkIn.mutate(appointment.id)}
											>
												{copy.CHECK_IN}
											</Button>
										) : (
											<span className="ticket-glyphs font-bold">{appointment.ticketNumber ?? ""}</span>
										)}
									</td>
								</tr>
							),
						)}
					</tbody>
				</table>
			</div>
		</div>
	);
};
