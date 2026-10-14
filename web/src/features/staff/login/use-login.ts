import {
	API_PATH,
	ROLE,
	type TClinicSummary,
	type TDemoView,
	type TLoginInput,
	type TStaffSessionView,
} from "@clinic-queue/contracts";
import {
	type UseMutationResult,
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { apiGet, apiPost } from "../../../lib/api-client.ts";
import { QUERY_KEY } from "../../../shared/query-keys.ts";
import { PAGE } from "../../../shared/routes.ts";

export const useClinics = (): UseQueryResult<readonly TClinicSummary[]> =>
	useQuery({
		queryKey: QUERY_KEY.CLINICS,
		queryFn: (): Promise<readonly TClinicSummary[]> => apiGet(API_PATH.PUBLIC_CLINICS),
	});

export const useDemo = (): UseQueryResult<TDemoView> =>
	useQuery({
		queryKey: QUERY_KEY.DEMO,
		queryFn: (): Promise<TDemoView> => apiGet(API_PATH.DEMO),
		retry: false,
	});

export const useLogin = (): UseMutationResult<TStaffSessionView, unknown, TLoginInput> => {
	const client = useQueryClient();
	const navigate = useNavigate();
	return useMutation({
		mutationFn: (input: TLoginInput): Promise<TStaffSessionView> => apiPost(API_PATH.LOGIN, input),
		onSuccess: (view: TStaffSessionView): void => {
			client.setQueryData(QUERY_KEY.SESSION, view);
			void navigate(view.staff.role === ROLE.DOCTOR ? PAGE.DOCTOR : PAGE.DESK);
		},
	});
};
