import { ROLE, type TDoctorView, type TRoomView, type TScheduleView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { ICON, Icon } from "../../../components/icon.tsx";
import { ErrorState, Skeleton } from "../../../components/state-views.tsx";
import { Badge, Card, CardHeader } from "../../../components/surface.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { INSIGHTS_MESSAGE } from "../../../messages/insights/message.ts";
import { SLOT_TYPE_LABEL, WEEKDAY_LABEL } from "../../../messages/labels/message.ts";
import { useStaffSession } from "../layout/use-session.ts";
import { PageHeader } from "../shared/page-header.tsx";
import { ScheduleForm } from "./_components/schedule-form.tsx";
import { useSettings } from "./_hooks/use-settings.ts";

export const SettingsPage: FC = (): ReactElement => {
	const copy = useCopy(INSIGHTS_MESSAGE);
	const weekdays = useCopy(WEEKDAY_LABEL) as Readonly<Record<string, string>>;
	const slotTypes = useCopy(SLOT_TYPE_LABEL);
	const session = useStaffSession();
	const settings = useSettings(session.clinic.id);
	const loading = settings.doctors.isPending || settings.rooms.isPending || settings.schedules.isPending;
	const failure = settings.doctors.error ?? settings.rooms.error ?? settings.schedules.error;
	return (
		<>
			<PageHeader title={copy.SETTINGS_TITLE} />
			{loading ? <Skeleton lines={8} /> : null}
			{failure === null ? null : <ErrorState error={failure} />}
			<div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
				<div className="space-y-6">
					<Card>
						<CardHeader title={copy.SETTINGS_DOCTORS} />
						<ul className="divide-y divide-line">
							{A.map(
								settings.doctors.data ?? [],
								(doctor: TDoctorView): ReactElement => (
									<li key={doctor.id} className="flex items-center gap-3 px-5 py-3">
										<Icon name={ICON.STETHOSCOPE} className="h-5 w-5 text-teal" />
										<div>
											<p className="font-semibold">{doctor.name}</p>
											<p className="text-sm text-ink-muted">{doctor.specialty}</p>
										</div>
									</li>
								),
							)}
						</ul>
					</Card>
					<Card>
						<CardHeader title={copy.SETTINGS_ROOMS} />
						<ul className="divide-y divide-line">
							{A.map(
								settings.rooms.data ?? [],
								(room: TRoomView): ReactElement => (
									<li key={room.id} className="flex items-center justify-between gap-3 px-5 py-3">
										<p className="font-semibold">{room.name}</p>
										<Badge>{copy.PREFIX(room.ticketPrefix)}</Badge>
									</li>
								),
							)}
						</ul>
					</Card>
				</div>
				<div className="space-y-6">
					<Card>
						<CardHeader title={copy.SETTINGS_SCHEDULES} />
						<div className="overflow-x-auto">
							<table className="w-full min-w-[32rem] text-left text-sm">
								<thead className="bg-mist text-ink-muted">
									<tr>
										<th className="px-4 py-2.5 font-semibold">{copy.FIELD_WEEKDAY}</th>
										<th className="px-4 py-2.5 font-semibold">{copy.FIELD_DOCTOR}</th>
										<th className="px-4 py-2.5 font-semibold">{copy.FIELD_ROOM}</th>
										<th className="px-4 py-2.5 font-semibold">{copy.FIELD_START}</th>
										<th className="px-4 py-2.5 font-semibold">{copy.FIELD_TYPE}</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-line">
									{A.map(
										settings.schedules.data ?? [],
										(schedule: TScheduleView): ReactElement => (
											<tr key={schedule.id}>
												<td className="px-4 py-2">{weekdays[String(schedule.weekday)]}</td>
												<td className="px-4 py-2">{schedule.doctorName}</td>
												<td className="px-4 py-2">{schedule.roomName}</td>
												<td className="tabular px-4 py-2">
													{schedule.startTime} - {schedule.endTime}
												</td>
												<td className="px-4 py-2">{slotTypes[schedule.slotType]}</td>
											</tr>
										),
									)}
								</tbody>
							</table>
						</div>
					</Card>
					{session.staff.role === ROLE.ADMIN ? (
						<ScheduleForm settings={settings} />
					) : (
						<p className="text-sm text-ink-muted">{copy.SETTINGS_ADMIN_ONLY}</p>
					)}
				</div>
			</div>
		</>
	);
};
