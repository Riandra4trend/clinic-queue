import type { FC, ReactElement } from "react";
import { useParams } from "react-router";
import { PatientShell } from "../../components/patient-shell.tsx";
import { ErrorState, Skeleton } from "../../components/state-views.tsx";
import { Card } from "../../components/surface.tsx";
import { useCopy } from "../../lib/locale-context.tsx";
import { COMMON_MESSAGE } from "../../messages/common/message.ts";
import { PATIENT_MESSAGE } from "../../messages/patient/message.ts";
import { PAGE_PARAM } from "../../shared/routes.ts";
import { BookingConfirmed } from "./_components/booking-confirmed.tsx";
import { DoctorPicker } from "./_components/doctor-picker.tsx";
import { PatientForm } from "./_components/patient-form.tsx";
import { SlotPicker } from "./_components/slot-picker.tsx";
import { useBooking } from "./_hooks/use-booking.ts";

type TStepProps = {
	title: string;
	children: ReactElement;
};

const Step: FC<TStepProps> = (props): ReactElement => (
	<Card className="space-y-3 p-4">
		<h2 className="text-base font-bold text-ink">{props.title}</h2>
		{props.children}
	</Card>
);

export const BookingPage: FC = (): ReactElement => {
	const copy = useCopy(PATIENT_MESSAGE);
	const common = useCopy(COMMON_MESSAGE);
	const booking = useBooking(useParams()[PAGE_PARAM.SLUG] ?? "");
	const clinic = booking.clinic.data;
	return (
		<PatientShell
			title={clinic?.clinic.name ?? common.APP_NAME}
			subtitle={clinic?.clinic.city ?? copy.BOOK_TITLE}
		>
			{booking.clinic.isPending ? <Skeleton lines={6} className="rounded-xl bg-surface p-6" /> : null}
			{booking.clinic.isError ? (
				<ErrorState error={booking.clinic.error} onRetry={(): void => void booking.clinic.refetch()} />
			) : null}
			{booking.book.isSuccess ? <BookingConfirmed confirmation={booking.book.data} /> : null}
			{clinic === undefined || booking.book.isSuccess ? null : (
				<>
					<h1 className="text-2xl font-bold text-ink">{copy.BOOK_TITLE}</h1>
					<Step title={copy.BOOK_STEP_DOCTOR}>
						<DoctorPicker
							doctors={clinic.doctors}
							selected={booking.doctor?.id ?? null}
							onSelect={booking.chooseDoctor}
						/>
					</Step>
					{booking.doctor === null ? null : (
						<Step title={copy.BOOK_STEP_TIME}>
							<SlotPicker
								days={booking.days}
								date={booking.date}
								workDays={booking.doctor.weekdays}
								slots={booking.slots.data}
								loading={booking.slots.isFetching && booking.slots.data === undefined}
								error={booking.slots.isError ? booking.slots.error : null}
								slotAt={booking.slotAt}
								onDate={booking.chooseDate}
								onSlot={booking.chooseSlot}
							/>
						</Step>
					)}
					{booking.slotAt === null ? null : (
						<Step title={copy.BOOK_STEP_DETAILS}>
							<PatientForm
								form={booking.form}
								disabled={booking.slotAt === null}
								busy={booking.book.isPending}
								error={booking.book.isError ? booking.book.error : null}
								onChange={booking.updateForm}
								onSubmit={booking.submit}
							/>
						</Step>
					)}
				</>
			)}
		</PatientShell>
	);
};
