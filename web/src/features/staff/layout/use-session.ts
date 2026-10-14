import { API_PATH, ROLE, type TRole, type TStaffSessionView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import {
	type UseMutationResult,
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useNavigate, useOutletContext } from "react-router";
import { apiGet, apiPost } from "../../../lib/api-client.ts";
import { QUERY_KEY } from "../../../shared/query-keys.ts";
import { PAGE } from "../../../shared/routes.ts";

export const useSessionQuery = (): UseQueryResult<TStaffSessionView> =>
	useQuery({
		queryKey: QUERY_KEY.SESSION,
		queryFn: (): Promise<TStaffSessionView> => apiGet(API_PATH.ME),
		retry: false,
	});

export const useStaffSession = (): TStaffSessionView => useOutletContext<TStaffSessionView>();

export const useLogout = (): UseMutationResult<void, unknown, void> => {
	const client = useQueryClient();
	const navigate = useNavigate();
	return useMutation({
		mutationFn: (): Promise<void> => apiPost<void>(API_PATH.LOGOUT),
		onSettled: (): void => {
			client.clear();
			void navigate(PAGE.STAFF_LOGIN);
		},
	});
};

const SUPERVISORS: readonly TRole[] = [ROLE.ADMIN, ROLE.DESK];

export const canSupervise = (role: TRole): boolean => A.includes(SUPERVISORS, role);
