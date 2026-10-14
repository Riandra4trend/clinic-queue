import { A, G } from "@mobily/ts-belt";
import type { TQueueState } from "../queue/queue-types.ts";
import type { TPlannedVisit } from "./seed-visits.ts";
import { createAgenda, SIM_EVENT, type TSimEvent } from "./sim-agenda.ts";
import type { TRoomOpening, TSimContext, TSimOptions, TSimRuntime } from "./sim-context.ts";
import { createSimHandler } from "./sim-handlers.ts";

export const simulateDay = (
	sim: TSimContext,
	visits: readonly TPlannedVisit[],
	options: TSimOptions,
): TQueueState => {
	const agenda = createAgenda();
	const runtime: TSimRuntime = {
		state: sim.app.queue.current(sim.seeded.clinic),
		visits: new Map<string, TPlannedVisit>(),
		skipped: new Set<string>(),
	};
	const handle = createSimHandler(sim, agenda, runtime, options);
	A.forEach(visits, (visit: TPlannedVisit): void => {
		if (G.isNotNullable(visit.arrivesAt)) {
			agenda.push({ at: visit.arrivesAt, kind: SIM_EVENT.ARRIVE, visit });
		}
	});
	A.forEach(options.openings, (opening: TRoomOpening): void =>
		agenda.push({ at: opening.at, kind: SIM_EVENT.OPEN, roomId: opening.roomId }),
	);
	let event: TSimEvent | null = agenda.next(options.horizon);
	while (event !== null) {
		sim.clock.set(event.at);
		handle(event);
		event = agenda.next(options.horizon);
	}
	return runtime.state;
};
