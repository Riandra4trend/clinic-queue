import { SLOT_TYPE, type TDoctorView, type TRoomView, type TSlotType } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Button } from "../../../../components/button.tsx";
import { SelectField, TextField } from "../../../../components/fields.tsx";
import { ICON, Icon } from "../../../../components/icon.tsx";
import { ErrorState } from "../../../../components/state-views.tsx";
import { Card, CardHeader } from "../../../../components/surface.tsx";
import { useCopy } from "../../../../lib/locale-context.tsx";
import { INSIGHTS_MESSAGE } from "../../../../messages/insights/message.ts";
import { SLOT_TYPE_LABEL, WEEKDAY_LABEL } from "../../../../messages/labels/message.ts";
import type { TSettings } from "../_hooks/use-settings.ts";

const WEEKDAYS: readonly number[] = [1, 2, 3, 4, 5, 6, 0];
const SLOT_TYPES: readonly TSlotType[] = [
	SLOT_TYPE.GENERAL,
	SLOT_TYPE.FOLLOW_UP,
	SLOT_TYPE.DENTAL,
	SLOT_TYPE.CHILD,
];

type TScheduleFormProps = {
	settings: TSettings;
};

export const ScheduleForm: FC<TScheduleFormProps> = (props): ReactElement => {
	const copy = useCopy(INSIGHTS_MESSAGE);
	const weekdays = useCopy(WEEKDAY_LABEL) as Readonly<Record<string, string>>;
	const slotTypes = useCopy(SLOT_TYPE_LABEL);
	const settings = props.settings;
	const draft = settings.draft;
	return (
		<Card>
			<CardHeader title={copy.SETTINGS_ADD_SCHEDULE} />
			<form className="grid gap-3 p-4 sm:grid-cols-2" onSubmit={settings.submit}>
				<SelectField
					label={copy.FIELD_DOCTOR}
					value={draft.doctorId}
					onChange={(event): void => settings.updateDraft({ doctorId: event.target.value })}
				>
					{A.map(
						settings.doctors.data ?? [],
						(doctor: TDoctorView): ReactElement => (
							<option key={doctor.id} value={doctor.id}>
								{doctor.name}
							</option>
						),
					)}
				</SelectField>
				<SelectField
					label={copy.FIELD_ROOM}
					value={draft.roomId}
					onChange={(event): void => settings.updateDraft({ roomId: event.target.value })}
				>
					{A.map(
						settings.rooms.data ?? [],
						(room: TRoomView): ReactElement => (
							<option key={room.id} value={room.id}>
								{room.name}
							</option>
						),
					)}
				</SelectField>
				<SelectField
					label={copy.FIELD_WEEKDAY}
					value={draft.weekday}
					onChange={(event): void => settings.updateDraft({ weekday: Number(event.target.value) })}
				>
					{A.map(
						WEEKDAYS,
						(day: number): ReactElement => (
							<option key={day} value={day}>
								{weekdays[String(day)]}
							</option>
						),
					)}
				</SelectField>
				<SelectField
					label={copy.FIELD_TYPE}
					value={draft.slotType}
					onChange={(event): void => settings.updateDraft({ slotType: event.target.value as TSlotType })}
				>
					{A.map(
						SLOT_TYPES,
						(slotType: TSlotType): ReactElement => (
							<option key={slotType} value={slotType}>
								{slotTypes[slotType]}
							</option>
						),
					)}
				</SelectField>
				<TextField
					label={copy.FIELD_START}
					type="time"
					value={draft.startTime}
					onChange={(event): void => settings.updateDraft({ startTime: event.target.value })}
				/>
				<TextField
					label={copy.FIELD_END}
					type="time"
					value={draft.endTime}
					onChange={(event): void => settings.updateDraft({ endTime: event.target.value })}
				/>
				<TextField
					label={copy.FIELD_SLOT}
					type="number"
					min={5}
					max={60}
					value={draft.slotMinutes}
					onChange={(event): void => settings.updateDraft({ slotMinutes: Number(event.target.value) })}
				/>
				<div className="flex items-end">
					<Button type="submit" className="w-full" busy={settings.create.isPending}>
						{copy.SETTINGS_ADD_SCHEDULE}
					</Button>
				</div>
				{settings.create.isError ? (
					<div className="sm:col-span-2">
						<ErrorState error={settings.create.error} compact={true} />
					</div>
				) : null}
				{settings.create.isSuccess ? (
					<p className="flex items-center gap-2 text-sm font-semibold text-teal-strong sm:col-span-2">
						<Icon name={ICON.CHECK} className="h-4 w-4" />
						{copy.SCHEDULE_SAVED}
					</p>
				) : null}
			</form>
		</Card>
	);
};
