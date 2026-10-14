import { HEADER, type TErrorCode, type TErrorEnvelope } from "@clinic-queue/contracts";
import { logger, WEB_LOG_EVENT } from "./logger.ts";

export const CLIENT_ERROR = {
	NETWORK: "network",
	UNEXPECTED: "unexpected",
} as const;
export type TClientErrorCode = (typeof CLIENT_ERROR)[keyof typeof CLIENT_ERROR];

export class EApiError extends Error {
	readonly code: TErrorCode | TClientErrorCode;
	readonly status: number;
	readonly requestId: string | null;
	readonly details: unknown;

	constructor(
		code: TErrorCode | TClientErrorCode,
		status: number,
		requestId: string | null,
		details: unknown,
	) {
		super(code);
		this.name = "EApiError";
		this.code = code;
		this.status = status;
		this.requestId = requestId;
		this.details = details;
	}
}

const JSON_TYPE = "application/json";
const NO_CONTENT = 204;
const METHOD = { GET: "GET", POST: "POST" } as const;

const isEnvelope = (value: unknown): value is TErrorEnvelope =>
	typeof value === "object" && value !== null && "error" in value;

const failureOf = async (response: Response): Promise<EApiError> => {
	const body: unknown = await response.json().catch((): null => null);
	const requestId = response.headers.get(HEADER.REQUEST_ID);
	return isEnvelope(body)
		? new EApiError(body.error.code, response.status, body.error.request_id, body.error.details)
		: new EApiError(CLIENT_ERROR.UNEXPECTED, response.status, requestId, null);
};

const send = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
	const response = await fetch(path, {
		method,
		credentials: "same-origin",
		headers: body === undefined ? {} : { [HEADER.CONTENT_TYPE]: JSON_TYPE },
		...(body === undefined ? {} : { body: JSON.stringify(body) }),
	}).catch((error: unknown): never => {
		logger.warn(WEB_LOG_EVENT.NETWORK_ERROR, { path, error: String(error) });
		throw new EApiError(CLIENT_ERROR.NETWORK, 0, null, null);
	});
	if (!response.ok) {
		throw await failureOf(response);
	}
	return response.status === NO_CONTENT ? (undefined as T) : ((await response.json()) as T);
};

export const apiGet = <T>(path: string): Promise<T> => send<T>(METHOD.GET, path);

export const apiPost = <T>(path: string, body?: unknown): Promise<T> =>
	send<T>(METHOD.POST, path, body ?? {});

export const isApiError = (value: unknown): value is EApiError => value instanceof EApiError;
