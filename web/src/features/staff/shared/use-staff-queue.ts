import { API_PATH, type TStaffQueueView } from "@clinic-queue/contracts";
import {
	type UseMutationResult,
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";
import { apiGet, apiPost } from "../../../lib/api-client.ts";
import { type TStreamState, useEventStream } from "../../../lib/use-event-stream.ts";
import { QUERY_KEY } from "../../../shared/query-keys.ts";

export type TStaffQueue = {
	query: UseQueryResult<TStaffQueueView>;
	stream: TStreamState;
};

export const useStaffQueue = (clinicId: string): TStaffQueue => {
	const client = useQueryClient();
	const query = useQuery({
		queryKey: QUERY_KEY.queue(clinicId),
		queryFn: (): Promise<TStaffQueueView> => apiGet(API_PATH.clinicQueue(clinicId)),
	});
	const onSnapshot = useCallback(
		(view: TStaffQueueView): void => {
			client.setQueryData(QUERY_KEY.queue(clinicId), view);
		},
		[client, clinicId],
	);
	const stream = useEventStream<TStaffQueueView>(API_PATH.clinicQueueStream(clinicId), onSnapshot);
	return { query, stream };
};

export type TQueueActionInput = {
	path: string;
	body?: unknown;
};

export const useQueueAction = (
	clinicId: string,
): UseMutationResult<TStaffQueueView, unknown, TQueueActionInput> => {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (input: TQueueActionInput): Promise<TStaffQueueView> => apiPost(input.path, input.body),
		onSuccess: (view: TStaffQueueView): void => {
			client.setQueryData(QUERY_KEY.queue(clinicId), view);
			void client.invalidateQueries({ queryKey: QUERY_KEY.outbox(clinicId) });
		},
	});
};
