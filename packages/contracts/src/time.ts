export const CLINIC_TIMEZONE = {
	WIB: "Asia/Jakarta",
	WITA: "Asia/Makassar",
	WIT: "Asia/Jayapura",
} as const;
export type TClinicTimezone = (typeof CLINIC_TIMEZONE)[keyof typeof CLINIC_TIMEZONE];

const OFFSET_MINUTES: Readonly<Record<TClinicTimezone, number>> = {
	[CLINIC_TIMEZONE.WIB]: 420,
	[CLINIC_TIMEZONE.WITA]: 480,
	[CLINIC_TIMEZONE.WIT]: 540,
};

export const MS_PER_MINUTE = 60_000;
export const MS_PER_DAY = 86_400_000;
const MINUTES_PER_HOUR = 60;
const DATE_LENGTH = 10;
const TIME_PAD = 2;

export const isClinicTimezone = (value: string): value is TClinicTimezone => value in OFFSET_MINUTES;

const offsetMs = (timezone: TClinicTimezone): number => OFFSET_MINUTES[timezone] * MS_PER_MINUTE;

const pad = (value: number): string => String(value).padStart(TIME_PAD, "0");

export const toServiceDate = (epochMs: number, timezone: TClinicTimezone): string =>
	new Date(epochMs + offsetMs(timezone)).toISOString().slice(0, DATE_LENGTH);

export const localMinuteOfDay = (epochMs: number, timezone: TClinicTimezone): number => {
	const local = new Date(epochMs + offsetMs(timezone));
	return local.getUTCHours() * MINUTES_PER_HOUR + local.getUTCMinutes();
};

export const formatClock = (epochMs: number, timezone: TClinicTimezone): string => {
	const minute = localMinuteOfDay(epochMs, timezone);
	return `${pad(Math.floor(minute / MINUTES_PER_HOUR))}:${pad(minute % MINUTES_PER_HOUR)}`;
};

export const parseClock = (clock: string): number => {
	const [hours = "0", minutes = "0"] = clock.split(":");
	return Number.parseInt(hours, 10) * MINUTES_PER_HOUR + Number.parseInt(minutes, 10);
};

export const minuteToClock = (minuteOfDay: number): string =>
	`${pad(Math.floor(minuteOfDay / MINUTES_PER_HOUR))}:${pad(minuteOfDay % MINUTES_PER_HOUR)}`;

export const startOfServiceDay = (serviceDate: string, timezone: TClinicTimezone): number =>
	Date.parse(`${serviceDate}T00:00:00.000Z`) - offsetMs(timezone);

export const atLocalMinute = (serviceDate: string, minuteOfDay: number, timezone: TClinicTimezone): number =>
	startOfServiceDay(serviceDate, timezone) + minuteOfDay * MS_PER_MINUTE;

export const endOfServiceDay = (serviceDate: string, timezone: TClinicTimezone): number =>
	startOfServiceDay(serviceDate, timezone) + MS_PER_DAY - 1;

export const addDays = (serviceDate: string, days: number): string =>
	new Date(Date.parse(`${serviceDate}T00:00:00.000Z`) + days * MS_PER_DAY)
		.toISOString()
		.slice(0, DATE_LENGTH);

export const weekdayOf = (serviceDate: string): number =>
	new Date(`${serviceDate}T00:00:00.000Z`).getUTCDay();

export const TIMEZONE_LABEL: Readonly<Record<TClinicTimezone, string>> = {
	[CLINIC_TIMEZONE.WIB]: "WIB",
	[CLINIC_TIMEZONE.WITA]: "WITA",
	[CLINIC_TIMEZONE.WIT]: "WIT",
};
