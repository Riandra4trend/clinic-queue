import { ERROR_CODE, type TErrorCode } from "@clinic-queue/contracts";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ERROR_MESSAGE } from "../messages/errors/message.ts";

const ERROR_STATUS = {
	[ERROR_CODE.VALIDATION_ERROR]: 422,
	[ERROR_CODE.NOT_FOUND]: 404,
	[ERROR_CODE.UNAUTHENTICATED]: 401,
	[ERROR_CODE.INVALID_CREDENTIALS]: 401,
	[ERROR_CODE.FORBIDDEN]: 403,
	[ERROR_CODE.CLINIC_NOT_FOUND]: 404,
	[ERROR_CODE.DOCTOR_NOT_FOUND]: 404,
	[ERROR_CODE.ROOM_NOT_FOUND]: 404,
	[ERROR_CODE.SCHEDULE_CONFLICT]: 409,
	[ERROR_CODE.SLOT_UNAVAILABLE]: 409,
	[ERROR_CODE.APPOINTMENT_NOT_FOUND]: 404,
	[ERROR_CODE.APPOINTMENT_NOT_TODAY]: 409,
	[ERROR_CODE.APPOINTMENT_NOT_ACTIVE]: 409,
	[ERROR_CODE.ALREADY_CHECKED_IN]: 409,
	[ERROR_CODE.TOKEN_INVALID]: 401,
	[ERROR_CODE.TOKEN_EXPIRED]: 401,
	[ERROR_CODE.DAY_NOT_OPEN]: 409,
	[ERROR_CODE.DAY_CLOSED]: 409,
	[ERROR_CODE.ROOM_NOT_OPEN]: 409,
	[ERROR_CODE.ROOM_ALREADY_OPEN]: 409,
	[ERROR_CODE.ROOM_BUSY]: 409,
	[ERROR_CODE.QUEUE_EMPTY]: 409,
	[ERROR_CODE.TICKET_NOT_FOUND]: 404,
	[ERROR_CODE.TICKET_NOT_WAITING]: 409,
	[ERROR_CODE.TICKET_NOT_CALLED]: 409,
	[ERROR_CODE.TICKET_NOT_ACTIVE]: 409,
	[ERROR_CODE.TICKET_FINISHED]: 409,
	[ERROR_CODE.RECALL_LIMIT_REACHED]: 409,
	[ERROR_CODE.SKIP_LIMIT_REACHED]: 409,
	[ERROR_CODE.ALREADY_FLAGGED]: 409,
	[ERROR_CODE.SAME_ROOM]: 409,
	[ERROR_CODE.TOO_MANY_ATTEMPTS]: 429,
	[ERROR_CODE.DEMO_DISABLED]: 404,
	[ERROR_CODE.INTERNAL_ERROR]: 500,
} as const satisfies Record<TErrorCode, ContentfulStatusCode>;

export class EAppError extends Error {
	readonly code: TErrorCode;
	readonly status: ContentfulStatusCode;
	readonly details: unknown;

	constructor(code: TErrorCode, details: unknown = null) {
		super(ERROR_MESSAGE[code]);
		this.name = "EAppError";
		this.code = code;
		this.status = ERROR_STATUS[code];
		this.details = details;
	}
}

export const appError = (code: TErrorCode, details: unknown = null): EAppError =>
	new EAppError(code, details);

export const isAppError = (value: unknown): value is EAppError => value instanceof EAppError;

export const ensure = (condition: boolean, code: TErrorCode, details: unknown = null): void => {
	if (!condition) {
		throw appError(code, details);
	}
};

export const required = <T>(value: T | null | undefined, code: TErrorCode): T => {
	if (value === null || value === undefined) {
		throw appError(code);
	}
	return value;
};
