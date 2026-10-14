import {
	API_PATH,
	QUERY_PARAM,
	type TBookingConfirmation,
	type TBookingInput,
	type TClinicPublicView,
	type TDoctorSlotsView,
	type TPublicDoctorView,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { type UseMutationResult, type UseQueryResult, useMutation, useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { apiGet, apiPost } from "../../../lib/api-client.ts";
import { addServiceDays } from "../../../lib/format.ts";
import { QUERY_KEY } from "../../../shared/query-keys.ts";

const DAYS_AHEAD = 7;

export type TBookingForm = {
	fullName: string;
	phone: string;
	birthYear: string;
	consent: boolean;
};

export type TBooking = {
	clinic: UseQueryResult<TClinicPublicView>;
	doctor: TPublicDoctorView | null;
	days: readonly string[];
	date: string | null;
	slots: UseQueryResult<TDoctorSlotsView>;
	slotAt: number | null;
	form: TBookingForm;
	book: UseMutationResult<TBookingConfirmation, unknown, TBookingInput>;
	chooseDoctor: (doctorId: string) => void;
	chooseDate: (date: string) => void;
	chooseSlot: (slotAt: number) => void;
	updateForm: (patch: Partial<TBookingForm>) => void;
	submit: (event: FormEvent<HTMLFormElement>) => void;
};

export const useBooking = (slug: string): TBooking => {
	const clinic = useQuery({
		queryKey: QUERY_KEY.clinic(slug),
		queryFn: (): Promise<TClinicPublicView> => apiGet(API_PATH.publicClinic(slug)),
	});
	const [doctorId, setDoctorId] = useState<string | null>(null);
	const [chosenDate, setChosenDate] = useState<string | null>(null);
	const [slotAt, setSlotAt] = useState<number | null>(null);
	const [form, setForm] = useState<TBookingForm>({ fullName: "", phone: "", birthYear: "", consent: true });
	const today = clinic.data?.today ?? null;
	const days = G.isNullable(today)
		? []
		: A.makeWithIndex(DAYS_AHEAD, (offset: number): string => addServiceDays(today, offset));
	const doctor =
		A.find(
			clinic.data?.doctors ?? [],
			(candidate: TPublicDoctorView): boolean => candidate.id === doctorId,
		) ?? null;
	const date = chosenDate ?? A.head(days) ?? null;
	const slots = useQuery({
		queryKey: QUERY_KEY.slots(slug, doctorId ?? "", date ?? ""),
		queryFn: (): Promise<TDoctorSlotsView> =>
			apiGet(`${API_PATH.publicSlots(slug)}?${QUERY_PARAM.DOCTOR}=${doctorId}&${QUERY_PARAM.DATE}=${date}`),
		enabled: doctorId !== null && date !== null,
	});
	const book = useMutation({
		mutationFn: (input: TBookingInput): Promise<TBookingConfirmation> =>
			apiPost(API_PATH.publicBook(slug), input),
		onError: (): void => {
			void slots.refetch();
		},
	});
	return {
		clinic,
		doctor,
		days,
		date,
		slots,
		slotAt,
		form,
		book,
		chooseDoctor: (id: string): void => {
			setDoctorId(id);
			setSlotAt(null);
		},
		chooseDate: (next: string): void => {
			setChosenDate(next);
			setSlotAt(null);
		},
		chooseSlot: setSlotAt,
		updateForm: (patch: Partial<TBookingForm>): void =>
			setForm((current: TBookingForm): TBookingForm => ({ ...current, ...patch })),
		submit: (event: FormEvent<HTMLFormElement>): void => {
			event.preventDefault();
			if (doctorId === null || slotAt === null) {
				return;
			}
			book.mutate({
				doctorId,
				slotAt,
				patient: {
					fullName: form.fullName,
					phone: form.phone,
					birthYear: Number(form.birthYear),
					whatsappConsent: form.consent,
				},
			});
		},
	};
};
