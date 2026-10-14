import { API_PATH, QUERY_PARAM, type TAuditEntryView, type TReplayView } from "@clinic-queue/contracts";
import { keepPreviousData, type UseQueryResult, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiGet } from "../../../../lib/api-client.ts";
import { QUERY_KEY } from "../../../../shared/query-keys.ts";

export const useAuditLog = (clinicId: string): UseQueryResult<readonly TAuditEntryView[]> =>
	useQuery({
		queryKey: QUERY_KEY.audit(clinicId),
		queryFn: (): Promise<readonly TAuditEntryView[]> => apiGet(API_PATH.audit(clinicId)),
	});

export type TReplay = {
	query: UseQueryResult<TReplayView>;
	seq: number | null;
	setSeq: (seq: number) => void;
};

export const useReplay = (clinicId: string): TReplay => {
	const [seq, setSeq] = useState<number | null>(null);
	const query = useQuery({
		queryKey: QUERY_KEY.replay(clinicId, seq),
		queryFn: (): Promise<TReplayView> =>
			apiGet(
				seq === null
					? API_PATH.clinicReplay(clinicId)
					: `${API_PATH.clinicReplay(clinicId)}?${QUERY_PARAM.SEQ}=${seq}`,
			),
		placeholderData: keepPreviousData,
	});
	return { query, seq, setSeq };
};
