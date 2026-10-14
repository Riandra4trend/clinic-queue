import { A, D } from "@mobily/ts-belt";
import { APP_ENV, type TLogEvent } from "../shared/log-events.ts";
import { APP_VERSION, SERVICE_NAME } from "../version.ts";
import { redactFields } from "./redact.ts";

export const LOG_LEVEL = {
	DEBUG: "debug",
	INFO: "info",
	WARN: "warn",
	ERROR: "error",
} as const;
export type TLogLevel = (typeof LOG_LEVEL)[keyof typeof LOG_LEVEL];

const LEVEL_RANK: Readonly<Record<TLogLevel, number>> = {
	[LOG_LEVEL.DEBUG]: 10,
	[LOG_LEVEL.INFO]: 20,
	[LOG_LEVEL.WARN]: 30,
	[LOG_LEVEL.ERROR]: 40,
};

export type TLogFields = Record<string, unknown>;
export type TLogFn = (event: TLogEvent, fields?: TLogFields) => void;
export type TLogSink = (line: string) => void;

export type TLogger = {
	debug: TLogFn;
	info: TLogFn;
	warn: TLogFn;
	error: TLogFn;
	child: (fields: TLogFields) => TLogger;
};

export type TLoggerOptions = {
	environment: string;
	minLevel: TLogLevel;
	base?: TLogFields;
	sink?: TLogSink;
	now?: () => number;
};

export const isLogLevel = (value: string): value is TLogLevel =>
	A.includes(D.values(LOG_LEVEL) as readonly string[], value);

const stdoutSink: TLogSink = (line: string): void => {
	process.stdout.write(`${line}\n`);
};

export const createLogger = (options: TLoggerOptions): TLogger => {
	const sink = options.sink ?? stdoutSink;
	const base = options.base ?? {};
	const now = options.now ?? Date.now;
	const emit =
		(level: TLogLevel): TLogFn =>
		(event: TLogEvent, fields: TLogFields = {}): void => {
			if (LEVEL_RANK[level] < LEVEL_RANK[options.minLevel]) {
				return;
			}
			sink(
				JSON.stringify({
					ts: new Date(now()).toISOString(),
					level,
					service: SERVICE_NAME,
					version: APP_VERSION,
					env: options.environment,
					msg: event,
					...redactFields(D.merge(base, fields)),
				}),
			);
		};
	return {
		debug: emit(LOG_LEVEL.DEBUG),
		info: emit(LOG_LEVEL.INFO),
		warn: emit(LOG_LEVEL.WARN),
		error: emit(LOG_LEVEL.ERROR),
		child: (fields: TLogFields): TLogger => createLogger({ ...options, base: D.merge(base, fields) }),
	};
};

export const silentLogger = (): TLogger =>
	createLogger({ environment: APP_ENV.TEST, minLevel: LOG_LEVEL.ERROR, sink: (): void => undefined });
