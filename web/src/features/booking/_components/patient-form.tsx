import type { FC, FormEvent, ReactElement } from "react";
import { BUTTON_SIZE, Button } from "../../../components/button.tsx";
import { Checkbox, TextField } from "../../../components/fields.tsx";
import { ErrorState } from "../../../components/state-views.tsx";
import { useCopy } from "../../../lib/locale-context.tsx";
import { PATIENT_MESSAGE } from "../../../messages/patient/message.ts";
import type { TBookingForm } from "../_hooks/use-booking.ts";

const MIN_YEAR = 1900;

type TPatientFormProps = {
	form: TBookingForm;
	disabled: boolean;
	busy: boolean;
	error: unknown;
	onChange: (patch: Partial<TBookingForm>) => void;
	onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export const PatientForm: FC<TPatientFormProps> = (props): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	return (
		<form className="space-y-4" onSubmit={props.onSubmit}>
			<TextField
				label={copy.FIELD_NAME}
				autoComplete="name"
				value={props.form.fullName}
				onChange={(event): void => props.onChange({ fullName: event.target.value })}
				minLength={3}
				required={true}
			/>
			<TextField
				label={copy.FIELD_PHONE}
				hint={copy.FIELD_PHONE_HINT}
				type="tel"
				autoComplete="tel"
				value={props.form.phone}
				onChange={(event): void => props.onChange({ phone: event.target.value })}
				required={true}
			/>
			<TextField
				label={copy.FIELD_BIRTH_YEAR}
				inputMode="numeric"
				value={props.form.birthYear}
				onChange={(event): void => props.onChange({ birthYear: event.target.value })}
				min={MIN_YEAR}
				required={true}
			/>
			<Checkbox
				label={copy.FIELD_CONSENT}
				hint={copy.FIELD_CONSENT_HINT}
				checked={props.form.consent}
				onChange={(event): void => props.onChange({ consent: event.target.checked })}
			/>
			{props.error === null ? null : <ErrorState error={props.error} compact={true} />}
			<Button
				type="submit"
				size={BUTTON_SIZE.LG}
				className="w-full"
				disabled={props.disabled}
				busy={props.busy}
			>
				{props.busy ? copy.BOOK_SUBMITTING : copy.BOOK_SUBMIT}
			</Button>
		</form>
	);
};
