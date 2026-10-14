type TValueOf<T> = T[keyof T];

export const ERROR_CODE = {
	VALIDATION_ERROR: "validation_error",
	NOT_FOUND: "not_found",
	UNAUTHENTICATED: "unauthenticated",
	INVALID_CREDENTIALS: "invalid_credentials",
	FORBIDDEN: "forbidden",
	CLINIC_NOT_FOUND: "clinic_not_found",
	DOCTOR_NOT_FOUND: "doctor_not_found",
	ROOM_NOT_FOUND: "room_not_found",
	SCHEDULE_CONFLICT: "schedule_conflict",
	SLOT_UNAVAILABLE: "slot_unavailable",
	APPOINTMENT_NOT_FOUND: "appointment_not_found",
	APPOINTMENT_NOT_TODAY: "appointment_not_today",
	APPOINTMENT_NOT_ACTIVE: "appointment_not_active",
	ALREADY_CHECKED_IN: "already_checked_in",
	TOKEN_INVALID: "token_invalid",
	TOKEN_EXPIRED: "token_expired",
	DAY_NOT_OPEN: "day_not_open",
	DAY_CLOSED: "day_closed",
	ROOM_NOT_OPEN: "room_not_open",
	ROOM_ALREADY_OPEN: "room_already_open",
	ROOM_BUSY: "room_busy",
	QUEUE_EMPTY: "queue_empty",
	TICKET_NOT_FOUND: "ticket_not_found",
	TICKET_NOT_WAITING: "ticket_not_waiting",
	TICKET_NOT_CALLED: "ticket_not_called",
	TICKET_NOT_ACTIVE: "ticket_not_active",
	TICKET_FINISHED: "ticket_finished",
	RECALL_LIMIT_REACHED: "recall_limit_reached",
	SKIP_LIMIT_REACHED: "skip_limit_reached",
	ALREADY_FLAGGED: "already_flagged",
	SAME_ROOM: "same_room",
	TOO_MANY_ATTEMPTS: "too_many_attempts",
	DEMO_DISABLED: "demo_disabled",
	INTERNAL_ERROR: "internal_error",
} as const;
export type TErrorCode = TValueOf<typeof ERROR_CODE>;

export type TValidationIssue = {
	loc: string;
	msg: string;
};

export type TErrorBody = {
	code: TErrorCode;
	message: string;
	details: unknown;
	request_id: string;
};

export type TErrorEnvelope = {
	error: TErrorBody;
};
