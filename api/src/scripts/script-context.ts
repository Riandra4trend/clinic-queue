import { rmSync } from "node:fs";
import { A } from "@mobily/ts-belt";
import { createAppContext, type TAppContext } from "../app-context.ts";
import { consoleOutboxNotifier } from "../notify/console-outbox-notifier.ts";
import { manualClock, type TManualClock } from "../platform/clock.ts";
import { EConfigError, readConfig, type TConfig } from "../platform/config.ts";
import { IN_MEMORY, openDatabase, type TDb } from "../platform/db/database.ts";
import { migrate } from "../platform/db/migrate.ts";
import { randomId } from "../platform/ids.ts";
import { createLogger, type TLogger } from "../platform/logger.ts";
import { APP_ENV, ENV_KEY } from "../shared/log-events.ts";

export const DEMO_PIN_DEFAULT = "246810";
const SQLITE_SIDECARS: readonly string[] = ["", "-wal", "-shm"];

export type TScriptContext = {
	config: TConfig;
	logger: TLogger;
	db: TDb;
	clock: TManualClock;
	app: TAppContext;
	now: number;
	pin: string;
};

export const demoPin = (config: TConfig): string => {
	if (config.demoPin === null && config.environment === APP_ENV.PRODUCTION) {
		throw new EConfigError(ENV_KEY.DEMO_PIN);
	}
	return config.demoPin ?? DEMO_PIN_DEFAULT;
};

export const removeDatabase = (path: string): void => {
	if (path !== IN_MEMORY) {
		A.forEach(SQLITE_SIDECARS, (suffix: string): void => rmSync(`${path}${suffix}`, { force: true }));
	}
};

export const openScriptContext = (): TScriptContext => {
	const config = readConfig(process.env);
	const logger = createLogger({ environment: config.environment, minLevel: config.logLevel });
	const now = config.clockStart === null ? Date.now() : Date.parse(config.clockStart);
	const clock = manualClock(now);
	const db = openDatabase(config.databasePath);
	migrate(db, logger);
	const app = createAppContext({
		config,
		db,
		clock: clock.now,
		logger,
		ids: randomId,
		notifier: consoleOutboxNotifier(logger),
	});
	return { config, logger, db, clock, app, now, pin: demoPin(config) };
};
