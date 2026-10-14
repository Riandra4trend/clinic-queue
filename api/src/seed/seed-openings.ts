import { atLocalMinute, MS_PER_MINUTE, parseClock, weekdayOf } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TSeededClinic } from "./seed-catalog.ts";
import type { TSeedRoom, TSeedSession } from "./seed-data.ts";
import { between } from "./seed-random.ts";
import type { TRoomOpening, TSimContext } from "./sim-context.ts";

const LATE_DOCTOR_MINUTES = 110;
const MAX_OPENING_DELAY_MINUTES = 12;

const firstSessionMinute = (room: TSeedRoom, weekday: number): number | null => {
	const sessions = A.filter(room.sessions, (session: TSeedSession): boolean =>
		A.includes(session.weekdays, weekday),
	);
	return A.isEmpty(sessions)
		? null
		: A.reduce(sessions, Number.POSITIVE_INFINITY, (earliest: number, session: TSeedSession): number =>
				Math.min(earliest, parseClock(session.start)),
			);
};

export const openingsFor = (
	sim: TSimContext,
	date: string,
	lateRoomKey: string | null,
): readonly TRoomOpening[] => {
	const weekday = weekdayOf(date);
	const starts = A.filterMap(
		sim.seeded.spec.rooms,
		(room: TSeedRoom): number | undefined => firstSessionMinute(room, weekday) ?? undefined,
	);
	const clinicStart = A.isEmpty(starts) ? null : A.reduce(starts, Number.POSITIVE_INFINITY, Math.min);
	return A.filterMap(sim.seeded.spec.rooms, (room: TSeedRoom): TRoomOpening | undefined => {
		const roomId = sim.seeded.roomIds[room.key];
		const start = A.isEmpty(room.sessions) ? clinicStart : firstSessionMinute(room, weekday);
		if (G.isNullable(roomId) || G.isNullable(start)) {
			return undefined;
		}
		const delay =
			room.key === lateRoomKey ? LATE_DOCTOR_MINUTES : between(sim.random, 0, MAX_OPENING_DELAY_MINUTES);
		return {
			roomId,
			at: atLocalMinute(date, start, sim.seeded.clinic.timezone) + Math.round(delay) * MS_PER_MINUTE,
		};
	});
};

export const procedureRoomOf = (seeded: TSeededClinic): string | null => {
	const room = A.find(seeded.spec.rooms, (candidate: TSeedRoom): boolean => A.isEmpty(candidate.sessions));
	return G.isNullable(room) ? null : (seeded.roomIds[room.key] ?? null);
};
