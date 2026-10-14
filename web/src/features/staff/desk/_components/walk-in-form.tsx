import { PRIORITY_FLAG, type TPriorityFlag, type TStaffRoomView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { Button } from "../../../../components/button.tsx";
import { Checkbox, SelectField, TextField } from "../../../../components/fields.tsx";
import { ICON, Icon } from "../../../../components/icon.tsx";
import { ErrorState } from "../../../../components/state-views.tsx";
import { Card, CardHeader } from "../../../../components/surface.tsx";
import { useCopy } from "../../../../lib/locale-context.tsx";
import { DESK_MESSAGE } from "../../../../messages/desk/message.ts";
import { FLAG_LABEL } from "../../../../messages/labels/message.ts";
import { NO_PRIORITY, useWalkInForm } from "../_hooks/use-walk-in-form.ts";

const FLAGS: readonly TPriorityFlag[] = [
	PRIORITY_FLAG.ELDERLY,
	PRIORITY_FLAG.PREGNANT,
	PRIORITY_FLAG.DISABILITY,
	PRIORITY_FLAG.URGENT,
];

type TWalkInFormProps = {
	clinicId: string;
	rooms: readonly TStaffRoomView[];
};

export const WalkInForm: FC<TWalkInFormProps> = (props): ReactElement => {
	const copy = useCopy(DESK_MESSAGE);
	const flagLabels = useCopy(FLAG_LABEL);
	const form = useWalkInForm(props.clinicId, props.rooms);
	const walkIn = form.mutation;
	return (
		<Card>
			<CardHeader title={copy.WALK_IN_TITLE} subtitle={copy.WALK_IN_HINT} />
			<form className="space-y-3 p-4" onSubmit={form.submit}>
				<SelectField
					label={copy.WALK_IN_ROOM}
					value={form.room}
					onChange={(event): void => form.setRoom(event.target.value)}
				>
					{A.map(
						props.rooms,
						(option: TStaffRoomView): ReactElement => (
							<option key={option.roomId} value={option.roomId}>
								{option.doctorName === null ? option.roomName : `${option.roomName}, ${option.doctorName}`}
							</option>
						),
					)}
				</SelectField>
				<TextField
					label={copy.WALK_IN_NAME}
					value={form.fullName}
					onChange={(event): void => form.setFullName(event.target.value)}
					minLength={3}
					required={true}
				/>
				<div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
					<TextField
						label={copy.WALK_IN_PHONE}
						inputMode="tel"
						value={form.phone}
						onChange={(event): void => form.setPhone(event.target.value)}
					/>
					<TextField
						label={copy.WALK_IN_BIRTH}
						inputMode="numeric"
						value={form.birthYear}
						onChange={(event): void => form.setBirthYear(event.target.value)}
					/>
				</div>
				<SelectField
					label={copy.WALK_IN_PRIORITY}
					value={form.priority}
					onChange={(event): void => form.setPriority(event.target.value)}
				>
					<option value={NO_PRIORITY}>{copy.WALK_IN_PRIORITY_NONE}</option>
					{A.map(
						FLAGS,
						(flag: TPriorityFlag): ReactElement => (
							<option key={flag} value={flag}>
								{flagLabels[flag]}
							</option>
						),
					)}
				</SelectField>
				{form.priority === NO_PRIORITY ? null : (
					<TextField
						label={copy.WALK_IN_REASON}
						value={form.reason}
						onChange={(event): void => form.setReason(event.target.value)}
						minLength={3}
						required={true}
					/>
				)}
				<Checkbox
					label={copy.WALK_IN_CONSENT}
					checked={form.consent}
					onChange={(event): void => form.setConsent(event.target.checked)}
				/>
				{walkIn.isError ? <ErrorState error={walkIn.error} compact={true} /> : null}
				{walkIn.isSuccess ? (
					<p
						className="flex items-center gap-2 rounded-md bg-teal-soft px-3 py-2 text-sm font-semibold text-ink"
						role="status"
					>
						<Icon name={ICON.CHECK} className="h-4 w-4" />
						{copy.WALK_IN_DONE(walkIn.data.ticketNumber, walkIn.data.roomName)}
					</p>
				) : null}
				<Button type="submit" className="w-full" busy={walkIn.isPending}>
					{copy.WALK_IN_SUBMIT}
				</Button>
			</form>
		</Card>
	);
};
