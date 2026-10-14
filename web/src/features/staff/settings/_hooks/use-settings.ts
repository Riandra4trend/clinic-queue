import {
	API_PATH,
	SLOT_TYPE,
	type TDoctorView,
	type TRoomView,
	type TScheduleCreateInput,
	type TScheduleView,
} from "@clinic-queue/contracts";
import {
	type UseMutationResult,
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { apiGet, apiPost } from "../../../../lib/api-client.ts";
import { QUERY_KEY } from "../../../../shared/query-keys.ts";

const PART = { DOCTORS: "doctors", ROOMS: "rooms", SCHEDULES: "schedules" } as const;

const DEFAULT_SCHEDULE: TScheduleCreateInput = {
	doctorId: "",
	roomId: "",
	weekday: 1,
	startTime: "08:00",
	endTime: "12:00",
	slotMinutes: 15,
	slotType: SLOT_TYPE.GENERAL,
};

export type TSettings = {
	doctors: UseQueryResult<readonly TDoctorView[]>;
	rooms: UseQueryResult<readonly TRoomView[]>;
	schedules: UseQueryResult<readonly TScheduleView[]>;
	draft: TScheduleCreateInput;
	updateDraft: (patch: Partial<TScheduleCreateInput>) => void;
	submit: (event: FormEvent<HTMLFormElement>) => void;
	create: UseMutationResult<TScheduleView, unknown, TScheduleCreateInput>;
};

export const useSettings = (clinicId: string): TSettings => {
	const client = useQueryClient();
	const doctors = useQuery({
		queryKey: QUERY_KEY.catalog(clinicId, PART.DOCTORS),
		queryFn: (): Promise<readonly TDoctorView[]> => apiGet(API_PATH.doctors(clinicId)),
	});
	const rooms = useQuery({
		queryKey: QUERY_KEY.catalog(clinicId, PART.ROOMS),
		queryFn: (): Promise<readonly TRoomView[]> => apiGet(API_PATH.rooms(clinicId)),
	});
	const schedules = useQuery({
		queryKey: QUERY_KEY.catalog(clinicId, PART.SCHEDULES),
		queryFn: (): Promise<readonly TScheduleView[]> => apiGet(API_PATH.schedules(clinicId)),
	});
	const [draft, setDraft] = useState<TScheduleCreateInput>(DEFAULT_SCHEDULE);
	const create = useMutation({
		mutationFn: (input: TScheduleCreateInput): Promise<TScheduleView> =>
			apiPost(API_PATH.schedules(clinicId), input),
		onSuccess: (): void => {
			void client.invalidateQueries({ queryKey: QUERY_KEY.catalog(clinicId, PART.SCHEDULES) });
		},
	});
	const resolved: TScheduleCreateInput = {
		...draft,
		doctorId: draft.doctorId === "" ? (doctors.data?.[0]?.id ?? "") : draft.doctorId,
		roomId: draft.roomId === "" ? (rooms.data?.[0]?.id ?? "") : draft.roomId,
	};
	return {
		doctors,
		rooms,
		schedules,
		draft: resolved,
		updateDraft: (patch: Partial<TScheduleCreateInput>): void =>
			setDraft((current: TScheduleCreateInput): TScheduleCreateInput => ({ ...current, ...patch })),
		submit: (event: FormEvent<HTMLFormElement>): void => {
			event.preventDefault();
			create.mutate(resolved);
		},
		create,
	};
};
