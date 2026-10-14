import { serve } from "@hono/node-server";
import { A } from "@mobily/ts-belt";
import { createApp } from "./app.ts";
import { createAppContext } from "./app-context.ts";
import { consoleOutboxNotifier } from "./notify/console-outbox-notifier.ts";
import { startingAt, systemClock } from "./platform/clock.ts";
import { readConfig } from "./platform/config.ts";
import { openDatabase } from "./platform/db/database.ts";
import { migrate } from "./platform/db/migrate.ts";
import { randomId } from "./platform/ids.ts";
import { createLogger } from "./platform/logger.ts";
import { LOG_EVENT } from "./shared/log-events.ts";

const DISPATCH_INTERVAL_MS = 5_000;
const SHUTDOWN_SIGNALS = ["SIGINT", "SIGTERM"] as const;

const config = readConfig(process.env);
const logger = createLogger({ environment: config.environment, minLevel: config.logLevel });
const clock = config.clockStart === null ? systemClock : startingAt(config.clockStart);
if (config.secretIsEphemeral) {
	logger.warn(LOG_EVENT.EPHEMERAL_SECRET);
}
const db = openDatabase(config.databasePath);
migrate(db, logger);
const context = createAppContext({
	config,
	db,
	clock,
	logger,
	ids: randomId,
	notifier: consoleOutboxNotifier(logger),
});
const server = serve({ fetch: createApp(context).fetch, port: config.port, hostname: config.host });
const dispatching = setInterval((): void => {
	void context.dispatcher.drain();
}, DISPATCH_INTERVAL_MS);
dispatching.unref();
logger.info(LOG_EVENT.SERVER_STARTED, {
	host: config.host,
	port: config.port,
	demo_mode: config.demoMode,
	demo_clock: config.clockStart,
	serves_web: config.webDistDir,
});

const shutdown = (signal: string): void => {
	logger.info(LOG_EVENT.SERVER_STOPPING, { signal });
	clearInterval(dispatching);
	server.close((): void => {
		void context.dispatcher.stop().then((): void => {
			db.close();
			process.exit(0);
		});
	});
	if ("closeAllConnections" in server) {
		server.closeAllConnections();
	}
};
A.forEach(SHUTDOWN_SIGNALS, (signal: string): void => {
	process.once(signal, (): void => shutdown(signal));
});
