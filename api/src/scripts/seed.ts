import { A } from "@mobily/ts-belt";
import { runSeed } from "../seed/seed-runner.ts";
import { LOG_EVENT } from "../shared/log-events.ts";
import { openScriptContext } from "./script-context.ts";

const context = openScriptContext();
if (!A.isEmpty(context.app.clinics.list())) {
	context.logger.warn(LOG_EVENT.SEED_SKIPPED, { clinics: A.length(context.app.clinics.list()) });
	context.db.close();
} else {
	const started = performance.now();
	const summary = await runSeed(context.app, context.clock, context.now, context.pin);
	context.logger.info(LOG_EVENT.SEED_COMPLETED, {
		...summary,
		duration_ms: Math.round(performance.now() - started),
	});
	await context.app.dispatcher.stop();
	context.db.close();
}
