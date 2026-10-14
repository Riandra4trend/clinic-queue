import { SELF_CHECK_IN_MODE, type TRoomView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { FC, ReactElement } from "react";
import { BUTTON_SIZE, Button } from "../../../components/button.tsx";
import { Checkbox, SelectField, TextField } from "../../../components/fields.tsx";
import { ErrorState } from "../../../components/state-views.tsx";
import { Card } from "../../../components/surface.tsx";
import { Tabs } from "../../../components/tabs.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { PATIENT_MESSAGE } from "../../../messages/patient/message.ts";
import type { TCheckInMode, TSelfCheckInState } from "../_hooks/use-self-check-in.ts";

type TCheckInFormProps = {
	state: TSelfCheckInState;
	rooms: readonly TRoomView[];
};

export const CheckInForm: FC<TCheckInFormProps> = (props): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	const { state } = props;
	const fields = state.fields;
	return (
		<Card className="p-4">
			<Tabs
				label={copy.CHECKIN_TITLE}
				active={state.mode}
				onChange={(mode: string): void => state.setMode(mode as TCheckInMode)}
				tabs={[
					{ id: SELF_CHECK_IN_MODE.APPOINTMENT, label: copy.CHECKIN_APPOINTMENT },
					{ id: SELF_CHECK_IN_MODE.WALK_IN, label: copy.CHECKIN_WALK_IN },
				]}
			/>
			<form className="space-y-4" onSubmit={state.submit}>
				{state.mode === SELF_CHECK_IN_MODE.APPOINTMENT ? (
					<>
						<TextField
							label={copy.CHECKIN_CODE}
							value={fields.bookingCode}
							onChange={(event): void => state.update({ bookingCode: event.target.value })}
							required={true}
							className="uppercase"
						/>
						<TextField
							label={copy.CHECKIN_LAST4}
							inputMode="numeric"
							maxLength={4}
							value={fields.phoneLast4}
							onChange={(event): void => state.update({ phoneLast4: event.target.value })}
							required={true}
						/>
					</>
				) : (
					<>
						<SelectField
							label={copy.CHECKIN_ROOM}
							value={fields.roomId}
							onChange={(event): void => state.update({ roomId: event.target.value })}
						>
							{A.map(
								props.rooms,
								(room: TRoomView): ReactElement => (
									<option key={room.id} value={room.id}>
										{room.name}
									</option>
								),
							)}
						</SelectField>
						<TextField
							label={copy.FIELD_NAME}
							value={fields.fullName}
							onChange={(event): void => state.update({ fullName: event.target.value })}
							minLength={3}
							required={true}
						/>
						<TextField
							label={copy.FIELD_PHONE}
							type="tel"
							value={fields.phone}
							onChange={(event): void => state.update({ phone: event.target.value })}
							required={true}
						/>
						<TextField
							label={copy.FIELD_BIRTH_YEAR}
							inputMode="numeric"
							value={fields.birthYear}
							onChange={(event): void => state.update({ birthYear: event.target.value })}
							required={true}
						/>
						<Checkbox
							label={copy.FIELD_CONSENT}
							hint={copy.FIELD_CONSENT_HINT}
							checked={fields.consent}
							onChange={(event): void => state.update({ consent: event.target.checked })}
						/>
					</>
				)}
				{state.checkIn.isError ? <ErrorState error={state.checkIn.error} compact={true} /> : null}
				<Button type="submit" size={BUTTON_SIZE.LG} className="w-full" busy={state.checkIn.isPending}>
					{copy.CHECKIN_SUBMIT}
				</Button>
			</form>
		</Card>
	);
};
