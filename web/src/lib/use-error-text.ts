import { ERROR_COPY } from "../messages/errors/message.ts";
import { isApiError } from "./api-client.ts";
import { useCopy } from "./locale-context.tsx";

export type TErrorText = {
	message: string;
	reference: string | null;
};

export const useErrorText = (error: unknown): TErrorText => {
	const copy = useCopy(ERROR_COPY);
	if (!isApiError(error)) {
		return { message: copy.unexpected, reference: null };
	}
	const message = (copy as Readonly<Record<string, unknown>>)[error.code];
	return {
		message: typeof message === "string" ? message : copy.unexpected,
		reference: error.requestId === null ? null : copy.REFERENCE(error.requestId),
	};
};
