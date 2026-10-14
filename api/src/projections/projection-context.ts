import { ROOM_PHASE, type TRoomPhase, type TWaitRange, WAIT_BASIS } from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { activeTicketOf, waitingInRoom } from "../queue/ordering.ts";
import type { TQueueState, TRoomState, TTicket } from "../queue/queue-types.ts";
import type { TDurationSamples } from "../waiting/duration-model.ts";
import { hashSeed } from "../waiting/prng.ts";
import {
	SIMULATION_RUNS,
	simulateWaits,
	type TWaitQuantiles,
	toWaitRange,
} from "../waiting/wait-estimator.ts";

export type TProjectionContext = {
	clinicId: string;
	clinicName: string;
	now: number;
	doctorNames: Readonly<Record<string, string>>;
	durations: Readonly<Record<string, TDurationSamples>>;
};

export type TRoomWaits = Readonly<Record<string, TWaitRange>>;

export const roomPhase = (room: TRoomState): TRoomPhase =>
	match(room)
		.when(
			(candidate: TRoomState): boolean => candidate.open,
			(): TRoomPhase => ROOM_PHASE.OPEN,
		)
		.when(
			(candidate: TRoomState): boolean => G.isNullable(candidate.openedAt),
			(): TRoomPhase => ROOM_PHASE.NOT_STARTED,
		)
		.otherwise((): TRoomPhase => ROOM_PHASE.CLOSED);

export const doctorNameOf = (context: TProjectionContext, room: TRoomState): string | null =>
	G.isNullable(room.doctorId) ? null : (context.doctorNames[room.doctorId] ?? null);

export const roomsOf = (state: TQueueState): readonly TRoomState[] => D.values(state.rooms);

export const computeRoomWaits = (
	state: TQueueState,
	room: TRoomState,
	context: TProjectionContext,
): TRoomWaits => {
	const waiting = waitingInRoom(state, room.roomId);
	const samples = context.durations[room.roomId];
	if (!room.open || A.isEmpty(waiting) || G.isNullable(samples)) {
		return {};
	}
	const active = activeTicketOf(state, room.roomId);
	const elapsed = G.isNullable(active?.calledAt) ? null : Math.max(0, context.now - active.calledAt);
	const quantiles = simulateWaits({
		samples: samples.values,
		positions: A.length(waiting),
		activeElapsedMs: elapsed,
		runs: SIMULATION_RUNS,
		seed: hashSeed(`${context.clinicId}:${room.roomId}:${state.seq}`),
	});
	const sampleSize = samples.basis === WAIT_BASIS.SCHEDULE ? 0 : A.length(samples.values);
	return D.fromPairs(
		A.zipWith(waiting, quantiles, (ticket: TTicket, wait: TWaitQuantiles): readonly [string, TWaitRange] => [
			ticket.ticketId,
			toWaitRange(wait, samples.basis, sampleSize),
		]),
	);
};
