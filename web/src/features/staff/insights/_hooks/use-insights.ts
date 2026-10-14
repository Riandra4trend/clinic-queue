import { API_PATH, type TNoShowInsightsView, type TWaitInsightsView } from "@clinic-queue/contracts";
import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { apiGet } from "../../../../lib/api-client.ts";
import { QUERY_KEY } from "../../../../shared/query-keys.ts";

export const useNoShowInsights = (clinicId: string): UseQueryResult<TNoShowInsightsView> =>
	useQuery({
		queryKey: QUERY_KEY.noShow(clinicId),
		queryFn: (): Promise<TNoShowInsightsView> => apiGet(API_PATH.noShowInsights(clinicId)),
	});

export const useWaitInsights = (clinicId: string): UseQueryResult<TWaitInsightsView> =>
	useQuery({
		queryKey: QUERY_KEY.wait(clinicId),
		queryFn: (): Promise<TWaitInsightsView> => apiGet(API_PATH.waitInsights(clinicId)),
	});
