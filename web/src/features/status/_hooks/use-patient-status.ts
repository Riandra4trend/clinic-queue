import { API_PATH, PATIENT_PHASE, QUERY_PARAM, type TPatientStatusView } from "@clinic-queue/contracts";
import {
	type UseMutationResult,
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { apiGet, apiPost } from "../../../lib/api-client.ts";
import { type TStreamState, useEventStream } from "../../../lib/use-event-stream.ts";
import { QUERY_KEY } from "../../../shared/query-keys.ts";

const CALL_VIBRATION: readonly number[] = [400, 150, 400, 150, 600];

export type TPatientStatus = {
	query: UseQueryResult<TPatientStatusView>;
	stream: TStreamState;
	cancel: UseMutationResult<TPatientStatusView, unknown, void>;
};

const withToken = (path: string, token: string): string =>
	`${path}?${QUERY_PARAM.TOKEN}=${encodeURIComponent(token)}`;

export const usePatientStatus = (token: string): TPatientStatus => {
	const client = useQueryClient();
	const key = QUERY_KEY.status(token);
	const query = useQuery({
		queryKey: key,
		queryFn: (): Promise<TPatientStatusView> => apiGet(withToken(API_PATH.STATUS, token)),
	});
	const onSnapshot = useCallback(
		(view: TPatientStatusView): void => {
			client.setQueryData(QUERY_KEY.status(token), view);
		},
		[client, token],
	);
	const stream = useEventStream<TPatientStatusView>(
		query.isError ? null : withToken(API_PATH.STATUS_STREAM, token),
		onSnapshot,
	);
	const cancel = useMutation({
		mutationFn: (): Promise<TPatientStatusView> => apiPost(API_PATH.STATUS_CANCEL, { token }),
		onSuccess: (view: TPatientStatusView): void => {
			client.setQueryData(QUERY_KEY.status(token), view);
		},
	});
	const lastPhase = useRef(query.data?.phase);
	useEffect((): void => {
		const phase = query.data?.phase;
		if (
			phase === PATIENT_PHASE.CALLED &&
			lastPhase.current !== PATIENT_PHASE.CALLED &&
			"vibrate" in navigator
		) {
			navigator.vibrate([...CALL_VIBRATION]);
		}
		lastPhase.current = phase;
	}, [query.data?.phase]);
	return { query, stream, cancel };
};
