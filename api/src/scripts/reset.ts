import { readConfig } from "../platform/config.ts";
import { runSeed } from "../seed/seed-runner.ts";
import { LOG_EVENT } from "../shared/log-events.ts";
import { openScriptContext, removeDatabase } from "./script-context.ts";

removeDatabase(readConfig(process.env).databasePath);
const context = openScriptContext();
const started = performance.now();
const summary = await runSeed(context.app, context.clock, context.now, context.pin);
context.logger.info(LOG_EVENT.SEED_COMPLETED, {
	...summary,
	duration_ms: Math.round(performance.now() - started),
});
await context.app.dispatcher.stop();
context.db.close();
