import {
	API_PATH,
	type TAppointmentView,
	type TCheckInQrView,
	type TCheckInResult,
	type TOutboxMessageView,
	type TRemindersResult,
	type TStatusLinkView,
	type TWalkInInput,
} from "@clinic-queue/contracts";
import {
	type UseMutationResult,
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { apiGet, apiPost } from "../../../../lib/api-client.ts";
import { QUERY_KEY } from "../../../../shared/query-keys.ts";

const OUTBOX_REFRESH_MS = 5_000;
const APPOINTMENTS_REFRESH_MS = 20_000;
const TICK_MS = 1_000;
const MS_PER_SECOND = 1_000;
const TODAY = "today";

export const useAppointments = (clinicId: string): UseQueryResult<readonly TAppointmentView[]> =>
	useQuery({
		queryKey: QUERY_KEY.appointments(clinicId, TODAY),
		queryFn: (): Promise<readonly TAppointmentView[]> => apiGet(API_PATH.clinicAppointments(clinicId)),
		refetchInterval: APPOINTMENTS_REFRESH_MS,
	});

export const useOutbox = (clinicId: string): UseQueryResult<readonly TOutboxMessageView[]> =>
	useQuery({
		queryKey: QUERY_KEY.outbox(clinicId),
		queryFn: (): Promise<readonly TOutboxMessageView[]> => apiGet(API_PATH.outbox(clinicId)),
		refetchInterval: OUTBOX_REFRESH_MS,
	});

export const useCheckInQr = (
	clinicId: string,
): { qr: UseQueryResult<TCheckInQrView>; secondsLeft: number } => {
	const qr = useQuery({
		queryKey: QUERY_KEY.checkInQr(clinicId),
		queryFn: (): Promise<TCheckInQrView> => apiGet(API_PATH.checkInQr(clinicId)),
		refetchInterval: (query): number => query.state.data?.rotateAfterMs ?? 60_000,
	});
	const [now, setNow] = useState(Date.now());
	useEffect((): (() => void) => {
		const timer = window.setInterval((): void => setNow(Date.now()), TICK_MS);
		return (): void => window.clearInterval(timer);
	}, []);
	const fetchedAt = qr.dataUpdatedAt;
	const rotateAfter = qr.data?.rotateAfterMs ?? 0;
	return { qr, secondsLeft: Math.max(0, Math.ceil((fetchedAt + rotateAfter - now) / MS_PER_SECOND)) };
};

const useInvalidateDesk = (clinicId: string): (() => void) => {
	const client = useQueryClient();
	return (): void => {
		void client.invalidateQueries({ queryKey: QUERY_KEY.appointments(clinicId, TODAY) });
		void client.invalidateQueries({ queryKey: QUERY_KEY.queue(clinicId) });
		void client.invalidateQueries({ queryKey: QUERY_KEY.outbox(clinicId) });
	};
};

export const useCheckInAppointment = (
	clinicId: string,
): UseMutationResult<TCheckInResult, unknown, string> => {
	const invalidate = useInvalidateDesk(clinicId);
	return useMutation({
		mutationFn: (appointmentId: string): Promise<TCheckInResult> =>
			apiPost(API_PATH.appointmentCheckIn(clinicId, appointmentId)),
		onSuccess: invalidate,
	});
};

export const useWalkIn = (clinicId: string): UseMutationResult<TCheckInResult, unknown, TWalkInInput> => {
	const invalidate = useInvalidateDesk(clinicId);
	return useMutation({
		mutationFn: (input: TWalkInInput): Promise<TCheckInResult> => apiPost(API_PATH.walkIns(clinicId), input),
		onSuccess: invalidate,
	});
};

export const useStatusLink = (clinicId: string, ticketId: string | null): UseQueryResult<TStatusLinkView> =>
	useQuery({
		queryKey: QUERY_KEY.statusLink(clinicId, ticketId ?? ""),
		queryFn: (): Promise<TStatusLinkView> => apiGet(API_PATH.ticketStatusLink(clinicId, ticketId ?? "")),
		enabled: ticketId !== null,
	});

export const useReminders = (clinicId: string): UseMutationResult<TRemindersResult, unknown, string> => {
	const invalidate = useInvalidateDesk(clinicId);
	return useMutation({
		mutationFn: (date: string): Promise<TRemindersResult> => apiPost(API_PATH.reminders(clinicId), { date }),
		onSuccess: invalidate,
	});
};
