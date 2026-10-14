import { A, D, G } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";

export const REDACTED = "[redacted]";

const SENSITIVE_KEY =
	/(secret|token|signature|password|pin|authorization|cookie|phone|email|full_?name|patient_?name|^name$|^to$|^body$|birth)/i;
const EMAIL_PATTERN = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const PHONE_PATTERN = /(?:\+?62[\s-]?|0)8[\d\s-]{7,13}\d/g;
const TOKEN_PATTERN = /[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/g;
const MAX_DEPTH = 4;
const VISIBLE_PREFIX = 5;
const VISIBLE_SUFFIX = 3;
const MIN_MASKABLE = 8;

export const maskString = (value: string): string =>
	value.replace(TOKEN_PATTERN, REDACTED).replace(EMAIL_PATTERN, REDACTED).replace(PHONE_PATTERN, REDACTED);

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
	G.isObject(value) && !G.isArray(value);

const serializeError = (error: Error): Record<string, unknown> => ({
	name: error.name,
	message: maskString(error.message),
	stack: G.isNullable(error.stack) ? null : maskString(error.stack),
});

const redactValue = (key: string, value: unknown, depth: number): unknown =>
	SENSITIVE_KEY.test(key)
		? REDACTED
		: match(value)
				.with(P.string, (text: string): string => maskString(text))
				.with(P.instanceOf(Error), (error: Error): Record<string, unknown> => serializeError(error))
				.with(P.array(), (items: readonly unknown[]): unknown =>
					depth >= MAX_DEPTH
						? REDACTED
						: A.map(items, (item: unknown): unknown => redactValue(key, item, depth + 1)),
				)
				.with(P.when(isPlainObject), (record: Record<string, unknown>): unknown =>
					depth >= MAX_DEPTH ? REDACTED : redactRecord(record, depth + 1),
				)
				.otherwise((other: unknown): unknown => other);

const redactRecord = (record: Record<string, unknown>, depth: number): Record<string, unknown> =>
	D.fromPairs(
		A.map(D.toPairs(record), ([key, value]: readonly [string, unknown]): readonly [string, unknown] => [
			key,
			redactValue(key, value, depth),
		]),
	);

export const redactFields = (fields: Record<string, unknown>): Record<string, unknown> =>
	redactRecord(fields, 0);

export const maskPhone = (phone: string): string =>
	phone.length < MIN_MASKABLE
		? REDACTED
		: `${phone.slice(0, VISIBLE_PREFIX)}****${phone.slice(-VISIBLE_SUFFIX)}`;
