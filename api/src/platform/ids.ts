import { randomBytes, randomInt } from "node:crypto";

export const ID_PREFIX = {
	CLINIC: "cln",
	DOCTOR: "doc",
	ROOM: "room",
	SCHEDULE: "sch",
	STAFF: "stf",
	PATIENT: "pat",
	APPOINTMENT: "apt",
	TICKET: "tkt",
	AUDIT: "aud",
	OUTBOX: "msg",
	REQUEST: "req",
} as const;
export type TIdPrefix = (typeof ID_PREFIX)[keyof typeof ID_PREFIX];

const ID_BYTES = 9;
const BOOKING_DIGITS = 4;
const BOOKING_SPACE = 10 ** BOOKING_DIGITS;

export type TIdSource = (prefix: TIdPrefix) => string;

export const randomId: TIdSource = (prefix: TIdPrefix): string =>
	`${prefix}_${randomBytes(ID_BYTES)
		.toString("base64url")
		.toLowerCase()
		.replace(/[^a-z0-9]/g, "x")}`;

export const sequentialIds = (): TIdSource => {
	let counter = 0;
	return (prefix: TIdPrefix): string => {
		counter += 1;
		return `${prefix}_${String(counter).padStart(6, "0")}`;
	};
};

export const bookingCode = (clinicCode: string, digits: number = randomInt(BOOKING_SPACE)): string =>
	`${clinicCode}-${String(digits % BOOKING_SPACE).padStart(BOOKING_DIGITS, "0")}`;
