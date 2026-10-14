import { randomBytes } from "node:crypto";
import { A, D } from "@mobily/ts-belt";
import { z } from "zod";
import { APP_ENV, ENV_KEY, type TAppEnv } from "../shared/log-events.ts";
import { LOG_LEVEL, type TLogLevel } from "./logger.ts";

const CONFIG_DEFAULT = {
	PORT: 8080,
	HOST: "127.0.0.1",
	DATABASE_PATH: "data/clinic-queue.db",
	PUBLIC_BASE_URL: "http://localhost:5173",
} as const;
const MIN_SECRET_LENGTH = 32;
const PLACEHOLDER_SECRET_PREFIX = "replace-with";
const EPHEMERAL_SECRET_BYTES = 48;
const TRUE_VALUES: readonly string[] = ["1", "true", "yes", "on"];

const flag = z
	.string()
	.optional()
	.transform((value: string | undefined): boolean | undefined =>
		value === undefined ? undefined : A.includes(TRUE_VALUES, value.toLowerCase()),
	);

const envSchema = z.object({
	[ENV_KEY.PORT]: z.coerce.number().int().min(1).max(65_535).default(CONFIG_DEFAULT.PORT),
	[ENV_KEY.HOST]: z.string().default(CONFIG_DEFAULT.HOST),
	[ENV_KEY.APP_ENV]: z
		.enum([APP_ENV.DEVELOPMENT, APP_ENV.TEST, APP_ENV.PRODUCTION])
		.default(APP_ENV.DEVELOPMENT),
	[ENV_KEY.LOG_LEVEL]: z.enum([LOG_LEVEL.DEBUG, LOG_LEVEL.INFO, LOG_LEVEL.WARN, LOG_LEVEL.ERROR]).optional(),
	[ENV_KEY.DATABASE_PATH]: z.string().min(1).default(CONFIG_DEFAULT.DATABASE_PATH),
	[ENV_KEY.APP_SECRET]: z.string().optional(),
	[ENV_KEY.PUBLIC_BASE_URL]: z.url().default(CONFIG_DEFAULT.PUBLIC_BASE_URL),
	[ENV_KEY.DEMO_MODE]: flag,
	[ENV_KEY.DEMO_PIN]: z
		.string()
		.regex(/^\d{4,8}$/)
		.optional(),
	[ENV_KEY.CLOCK_START]: z.iso.datetime({ offset: true }).optional(),
	[ENV_KEY.WEB_DIST_DIR]: z.string().optional(),
	[ENV_KEY.COOKIE_SECURE]: flag,
});

export type TConfig = {
	port: number;
	host: string;
	environment: TAppEnv;
	logLevel: TLogLevel;
	databasePath: string;
	secret: string;
	secretIsEphemeral: boolean;
	publicBaseUrl: string;
	demoMode: boolean;
	demoPin: string | null;
	clockStart: string | null;
	webDistDir: string | null;
	cookieSecure: boolean;
};

export class EConfigError extends Error {
	override readonly name = "EConfigError";
}

export const readConfig = (env: Readonly<Record<string, string | undefined>>): TConfig => {
	const parsed = envSchema.safeParse(
		D.filter(env, (value: string | undefined): boolean => value !== undefined && value !== ""),
	);
	if (!parsed.success) {
		throw new EConfigError(z.prettifyError(parsed.error));
	}
	const values = parsed.data;
	const environment = values[ENV_KEY.APP_ENV];
	const production = environment === APP_ENV.PRODUCTION;
	const secret = values[ENV_KEY.APP_SECRET];
	const weakSecret =
		secret === undefined || secret.length < MIN_SECRET_LENGTH || secret.startsWith(PLACEHOLDER_SECRET_PREFIX);
	if (production && weakSecret) {
		throw new EConfigError(ENV_KEY.APP_SECRET);
	}
	return {
		port: values[ENV_KEY.PORT],
		host: values[ENV_KEY.HOST],
		environment,
		logLevel: values[ENV_KEY.LOG_LEVEL] ?? (production ? LOG_LEVEL.INFO : LOG_LEVEL.DEBUG),
		databasePath: values[ENV_KEY.DATABASE_PATH],
		secret: secret ?? randomBytes(EPHEMERAL_SECRET_BYTES).toString("base64url"),
		secretIsEphemeral: secret === undefined,
		publicBaseUrl: values[ENV_KEY.PUBLIC_BASE_URL].replace(/\/$/, ""),
		demoMode: values[ENV_KEY.DEMO_MODE] ?? !production,
		demoPin: values[ENV_KEY.DEMO_PIN] ?? null,
		clockStart: values[ENV_KEY.CLOCK_START] ?? null,
		webDistDir: values[ENV_KEY.WEB_DIST_DIR] ?? null,
		cookieSecure: values[ENV_KEY.COOKIE_SECURE] ?? production,
	};
};
