import { ACTOR_TYPE, MS_PER_MINUTE, ROLE } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TAppContext } from "../app-context.ts";
import type { TManualClock } from "../platform/clock.ts";
import type { TActor, TQueueState } from "../queue/queue-types.ts";
import type { TRandom } from "../waiting/prng.ts";
import type { TSeededClinic } from "./seed-catalog.ts";
import type { TSeedRoom } from "./seed-data.ts";
import type { TPlannedVisit } from "./seed-visits.ts";

export type TSimContext = {
	app: TAppContext;
	clock: TManualClock;
	random: TRandom;
	seeded: TSeededClinic;
	procedureRoomId: string | null;
};

export type TRoomOpening = {
	roomId: string;
	at: number;
};

export type TSimOptions = {
	horizon: number;
	idleUntil: number;
	openings: readonly TRoomOpening[];
	audited: boolean;
};

export type TSimRuntime = {
	state: TQueueState;
	visits: Map<string, TPlannedVisit>;
	skipped: Set<string>;
};

export type TSimActors = {
	desk: TActor;
	forRoom: (roomId: string | null) => TActor;
};

export const minutes = (value: number): number => Math.round(value * MS_PER_MINUTE);

const staffActor = (id: string | undefined): TActor => ({ type: ACTOR_TYPE.STAFF, id: id ?? null });

export const simActors = (sim: TSimContext): TSimActors => {
	const desk = staffActor(sim.seeded.staffIds[ROLE.DESK]);
	return {
		desk,
		forRoom: (roomId: string | null): TActor => {
			const room = A.find(
				sim.seeded.spec.rooms,
				(candidate: TSeedRoom): boolean => sim.seeded.roomIds[candidate.key] === roomId,
			);
			return G.isNullable(room?.doctor) ? desk : staffActor(sim.seeded.staffIds[room.doctor]);
		},
	};
};
