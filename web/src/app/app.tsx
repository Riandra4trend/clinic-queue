import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type FC, type ReactElement, useState } from "react";
import { RouterProvider } from "react-router";
import { isApiError } from "../lib/api-client.ts";
import { LocaleProvider } from "../lib/locale-context.tsx";
import { createAppRouter } from "./router.tsx";

const MAX_RETRIES = 2;
const STALE_MS = 15_000;
const CLIENT_ERROR_FLOOR = 400;
const SERVER_ERROR_FLOOR = 500;

const shouldRetry = (failures: number, error: unknown): boolean =>
	failures < MAX_RETRIES &&
	!(isApiError(error) && error.status >= CLIENT_ERROR_FLOOR && error.status < SERVER_ERROR_FLOOR);

const createQueryClient = (): QueryClient =>
	new QueryClient({
		defaultOptions: {
			queries: { retry: shouldRetry, staleTime: STALE_MS, refetchOnWindowFocus: false },
			mutations: { retry: false },
		},
	});

export const App: FC = (): ReactElement => {
	const [client] = useState(createQueryClient);
	const [router] = useState(createAppRouter);
	return (
		<QueryClientProvider client={client}>
			<LocaleProvider>
				<RouterProvider router={router} />
			</LocaleProvider>
		</QueryClientProvider>
	);
};
