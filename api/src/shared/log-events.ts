export const LOG_EVENT = {
	SERVER_STARTED: "server.started",
	SERVER_STOPPING: "server.stopping",
	EPHEMERAL_SECRET: "config.ephemeral_secret",
	MIGRATION_APPLIED: "db.migration_applied",
	HTTP_REQUEST: "http.request",
	EXPECTED_ERROR: "http.expected_error",
	UNHANDLED_ERROR: "http.unhandled_error",
	QUEUE_EVENTS_APPENDED: "queue.events_appended",
	QUEUE_DAY_OPENED: "queue.day_opened",
	QUEUE_APPEND_CONFLICT: "queue.append_conflict",
	SSE_OPENED: "sse.opened",
	SSE_CLOSED: "sse.closed",
	SSE_SEND_FAILED: "sse.send_failed",
	NOTIFICATION_SENT: "notification.sent",
	NOTIFICATION_FAILED: "notification.failed",
	SEED_COMPLETED: "seed.completed",
	SEED_SKIPPED: "seed.skipped",
	LOGIN_FAILED: "auth.login_failed",
	BENCH_WAIT_SIMULATION: "bench.wait_simulation",
} as const;
export type TLogEvent = (typeof LOG_EVENT)[keyof typeof LOG_EVENT];

export const ENV_KEY = {
	PORT: "PORT",
	HOST: "HOST",
	APP_ENV: "APP_ENV",
	LOG_LEVEL: "LOG_LEVEL",
	DATABASE_PATH: "DATABASE_PATH",
	APP_SECRET: "APP_SECRET",
	PUBLIC_BASE_URL: "PUBLIC_BASE_URL",
	DEMO_MODE: "DEMO_MODE",
	DEMO_PIN: "DEMO_PIN",
	CLOCK_START: "CLOCK_START",
	WEB_DIST_DIR: "WEB_DIST_DIR",
	COOKIE_SECURE: "COOKIE_SECURE",
} as const;

export const APP_ENV = {
	DEVELOPMENT: "development",
	TEST: "test",
	PRODUCTION: "production",
} as const;
export type TAppEnv = (typeof APP_ENV)[keyof typeof APP_ENV];
