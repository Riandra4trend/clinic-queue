import {
	API_PATH,
	SELF_CHECK_IN_MODE,
	type TCheckInResult,
	type TClinicPublicView,
	type TSelfCheckInInput,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { type UseMutationResult, type UseQueryResult, useMutation, useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { apiGet, apiPost } from "../../../lib/api-client.ts";
import { QUERY_KEY } from "../../../shared/query-keys.ts";

export type TCheckInMode = (typeof SELF_CHECK_IN_MODE)[keyof typeof SELF_CHECK_IN_MODE];

export type TCheckInFields = {
	bookingCode: string;
	phoneLast4: string;
	roomId: string;
	fullName: string;
	phone: string;
	birthYear: string;
	consent: boolean;
};

export type TSelfCheckInState = {
	clinic: UseQueryResult<TClinicPublicView>;
	mode: TCheckInMode;
	fields: TCheckInFields;
	setMode: (mode: TCheckInMode) => void;
	update: (patch: Partial<TCheckInFields>) => void;
	submit: (event: FormEvent<HTMLFormElement>) => void;
	checkIn: UseMutationResult<TCheckInResult, unknown, TSelfCheckInInput>;
};

export const useSelfCheckIn = (key: string, slug: string): TSelfCheckInState => {
	const clinic = useQuery({
		queryKey: QUERY_KEY.clinic(slug),
		queryFn: (): Promise<TClinicPublicView> => apiGet(API_PATH.publicClinic(slug)),
		enabled: slug !== "",
	});
	const [mode, setMode] = useState<TCheckInMode>(SELF_CHECK_IN_MODE.APPOINTMENT);
	const [fields, setFields] = useState<TCheckInFields>({
		bookingCode: "",
		phoneLast4: "",
		roomId: "",
		fullName: "",
		phone: "",
		birthYear: "",
		consent: true,
	});
	const checkIn = useMutation({
		mutationFn: (input: TSelfCheckInInput): Promise<TCheckInResult> => apiPost(API_PATH.SELF_CHECK_IN, input),
	});
	const roomId = fields.roomId === "" ? (A.head(clinic.data?.rooms ?? [])?.id ?? "") : fields.roomId;
	return {
		clinic,
		mode,
		fields: { ...fields, roomId },
		setMode,
		update: (patch: Partial<TCheckInFields>): void =>
			setFields((current: TCheckInFields): TCheckInFields => ({ ...current, ...patch })),
		submit: (event: FormEvent<HTMLFormElement>): void => {
			event.preventDefault();
			checkIn.mutate(
				mode === SELF_CHECK_IN_MODE.APPOINTMENT
					? { mode, key, bookingCode: fields.bookingCode, phoneLast4: fields.phoneLast4 }
					: {
							mode,
							key,
							roomId,
							patient: {
								fullName: fields.fullName,
								phone: fields.phone,
								birthYear: Number(fields.birthYear),
								whatsappConsent: fields.consent,
							},
						},
			);
		},
		checkIn,
	};
};
