import { ERROR_CODE, type TErrorCode } from "@clinic-queue/contracts";

export const ERROR_MESSAGE: Readonly<Record<TErrorCode, string>> = {
	[ERROR_CODE.VALIDATION_ERROR]: "Some fields are missing or invalid.",
	[ERROR_CODE.NOT_FOUND]: "The requested resource was not found.",
	[ERROR_CODE.UNAUTHENTICATED]: "Please sign in to continue.",
	[ERROR_CODE.INVALID_CREDENTIALS]: "The clinic, username or PIN is not correct.",
	[ERROR_CODE.FORBIDDEN]: "You do not have access to this clinic or action.",
	[ERROR_CODE.CLINIC_NOT_FOUND]: "The clinic was not found.",
	[ERROR_CODE.DOCTOR_NOT_FOUND]: "The doctor was not found in this clinic.",
	[ERROR_CODE.ROOM_NOT_FOUND]: "The room was not found in this clinic.",
	[ERROR_CODE.SCHEDULE_CONFLICT]: "The room already has a session at that time.",
	[ERROR_CODE.SLOT_UNAVAILABLE]: "That time slot is no longer available.",
	[ERROR_CODE.APPOINTMENT_NOT_FOUND]: "The appointment was not found.",
	[ERROR_CODE.APPOINTMENT_NOT_TODAY]: "The appointment is not for today.",
	[ERROR_CODE.APPOINTMENT_NOT_ACTIVE]: "The appointment can no longer be changed.",
	[ERROR_CODE.ALREADY_CHECKED_IN]: "The patient has already checked in.",
	[ERROR_CODE.TOKEN_INVALID]: "The link or code is not valid.",
	[ERROR_CODE.TOKEN_EXPIRED]: "The link or code has expired.",
	[ERROR_CODE.DAY_NOT_OPEN]: "The queue for today has not been opened.",
	[ERROR_CODE.DAY_CLOSED]: "The queue for today is closed.",
	[ERROR_CODE.ROOM_NOT_OPEN]: "The doctor has not opened this room yet.",
	[ERROR_CODE.ROOM_ALREADY_OPEN]: "The room is already open.",
	[ERROR_CODE.ROOM_BUSY]: "Finish or skip the current patient first.",
	[ERROR_CODE.QUEUE_EMPTY]: "No patient is waiting for this room.",
	[ERROR_CODE.TICKET_NOT_FOUND]: "The ticket was not found.",
	[ERROR_CODE.TICKET_NOT_WAITING]: "The ticket is not waiting.",
	[ERROR_CODE.TICKET_NOT_CALLED]: "The ticket has not been called.",
	[ERROR_CODE.TICKET_NOT_ACTIVE]: "The ticket is not with the doctor.",
	[ERROR_CODE.TICKET_FINISHED]: "The ticket is already finished.",
	[ERROR_CODE.RECALL_LIMIT_REACHED]: "The ticket has been called again as often as the policy allows.",
	[ERROR_CODE.SKIP_LIMIT_REACHED]: "The ticket has been skipped as often as the policy allows.",
	[ERROR_CODE.ALREADY_FLAGGED]: "The ticket already has this priority flag.",
	[ERROR_CODE.SAME_ROOM]: "The ticket is already in that room.",
	[ERROR_CODE.TOO_MANY_ATTEMPTS]: "Too many wrong attempts. Please check in at the front desk.",
	[ERROR_CODE.DEMO_DISABLED]: "Demo mode is turned off.",
	[ERROR_CODE.INTERNAL_ERROR]: "Something went wrong on our side.",
};

export const VALIDATION_ISSUE = {
	TAKEN: "Already used by another room in this clinic.",
} as const;

export const FIELD = {
	TICKET_PREFIX: "ticketPrefix",
} as const;
