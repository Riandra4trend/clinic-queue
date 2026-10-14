import { match } from "ts-pattern";

type TLogFields = Record<string, unknown>;

const SERVICE = "clinic-queue-web";

const LEVEL = {
	INFO: "info",
	WARN: "warn",
	ERROR: "error",
} as const;
type TLevel = (typeof LEVEL)[keyof typeof LEVEL];

export const WEB_LOG_EVENT = {
	NETWORK_ERROR: "api.network_error",
	STREAM_ERROR: "sse.error",
	SERVICE_WORKER_FAILED: "pwa.service_worker_failed",
	SPEECH_FAILED: "display.speech_failed",
	RENDER_FAILED: "app.render_failed",
} as const;
export type TWebLogEvent = (typeof WEB_LOG_EVENT)[keyof typeof WEB_LOG_EVENT];

const sinkFor = (level: TLevel): ((line: string) => void) =>
	match(level)
		.with(LEVEL.ERROR, (): ((line: string) => void) => console.error)
		.with(LEVEL.WARN, (): ((line: string) => void) => console.warn)
		.with(LEVEL.INFO, (): ((line: string) => void) => console.info)
		.exhaustive();

const write = (level: TLevel, event: TWebLogEvent, fields: TLogFields): void =>
	sinkFor(level)(
		JSON.stringify({
			ts: new Date().toISOString(),
			level,
			service: SERVICE,
			version: __APP_VERSION__,
			msg: event,
			...fields,
		}),
	);

export const logger = {
	info: (event: TWebLogEvent, fields: TLogFields = {}): void => write(LEVEL.INFO, event, fields),
	warn: (event: TWebLogEvent, fields: TLogFields = {}): void => write(LEVEL.WARN, event, fields),
	error: (event: TWebLogEvent, fields: TLogFields = {}): void => write(LEVEL.ERROR, event, fields),
};
