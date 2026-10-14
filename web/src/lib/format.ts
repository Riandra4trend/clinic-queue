import { CLINIC_TIMEZONE, MS_PER_MINUTE, type TClinicTimezone } from "@clinic-queue/contracts";
import { INTL_LOCALE, type TLocale } from "./copy.ts";

const PERCENT_DIGITS = 0;
const DAY_MS = 86_400_000;
const MIDDAY = "T12:00:00.000Z";

const formatter = (
	locale: TLocale,
	options: Intl.DateTimeFormatOptions,
	timezone: TClinicTimezone,
): Intl.DateTimeFormat => new Intl.DateTimeFormat(INTL_LOCALE[locale], { ...options, timeZone: timezone });

export const formatTime = (
	epochMs: number,
	locale: TLocale,
	timezone: TClinicTimezone = CLINIC_TIMEZONE.WIB,
): string =>
	formatter(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, timezone).format(epochMs);

export const formatClockSeconds = (
	epochMs: number,
	locale: TLocale,
	timezone: TClinicTimezone = CLINIC_TIMEZONE.WIB,
): string =>
	formatter(
		locale,
		{ hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" },
		timezone,
	).format(epochMs);

export const formatLongDate = (
	epochMs: number,
	locale: TLocale,
	timezone: TClinicTimezone = CLINIC_TIMEZONE.WIB,
): string =>
	formatter(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, timezone).format(
		epochMs,
	);

export const serviceDateToEpoch = (serviceDate: string): number => Date.parse(`${serviceDate}${MIDDAY}`);

export const formatServiceDate = (serviceDate: string, locale: TLocale): string =>
	formatter(locale, { weekday: "long", day: "numeric", month: "long" }, CLINIC_TIMEZONE.WIB).format(
		serviceDateToEpoch(serviceDate),
	);

export const formatShortDay = (serviceDate: string, locale: TLocale): string =>
	formatter(locale, { weekday: "short", day: "numeric", month: "short" }, CLINIC_TIMEZONE.WIB).format(
		serviceDateToEpoch(serviceDate),
	);

export const formatPercent = (rate: number, locale: TLocale): string =>
	new Intl.NumberFormat(INTL_LOCALE[locale], {
		style: "percent",
		maximumFractionDigits: PERCENT_DIGITS,
	}).format(rate);

export const formatDecimal = (value: number, locale: TLocale, digits = 1): string =>
	new Intl.NumberFormat(INTL_LOCALE[locale], {
		maximumFractionDigits: digits,
		minimumFractionDigits: 0,
	}).format(value);

export const minutesSince = (from: number, now: number): number =>
	Math.max(0, Math.floor((now - from) / MS_PER_MINUTE));

export const addServiceDays = (serviceDate: string, days: number): string =>
	new Date(serviceDateToEpoch(serviceDate) + days * DAY_MS).toISOString().slice(0, 10);
