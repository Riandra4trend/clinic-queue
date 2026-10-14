import {
	ACTOR_TYPE,
	atLocalMinute,
	CLINIC_TIMEZONE,
	MS_PER_MINUTE,
	type TQueuePolicy,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { decide } from "../../src/queue/decide.ts";
import { DEFAULT_POLICY } from "../../src/queue/ordering.ts";
import { QUEUE_COMMAND, type TDecision, type TQueueCommand } from "../../src/queue/queue-commands.ts";
import type { TActor, TQueueEvent, TQueueState, TRoomPlan } from "../../src/queue/queue-types.ts";
import { applyEvent, emptyQueueState } from "../../src/queue/reducer.ts";

export const SERVICE_DATE = "2026-10-14";
export const SLOT_MINUTES = 15;
export const STAFF: TActor = { type: ACTOR_TYPE.STAFF, id: "staff_desk_test" };

export const at = (clock: string): number => {
	const [hours = "0", minutes = "0"] = clock.split(":");
	return atLocalMinute(
		SERVICE_DATE,
		Number.parseInt(hours, 10) * 60 + Number.parseInt(minutes, 10),
		CLINIC_TIMEZONE.WIB,
	);
};

export const slotAt = (start: string, index: number): number =>
	at(start) + index * SLOT_MINUTES * MS_PER_MINUTE;

export const roomPlan = (
	roomId: string,
	prefix: string,
	bookedIndexes: readonly number[],
	sessionEnd = "10:00",
): TRoomPlan => ({
	roomId,
	roomName: `Ruang ${prefix}`,
	ticketPrefix: prefix,
	doctorId: `doc_${roomId}`,
	sessions: [{ startAt: at("08:00"), endAt: at(sessionEnd), slotMinutes: SLOT_MINUTES }],
	bookedSlots: A.map(bookedIndexes, (index: number): number => slotAt("08:00", index)),
});

export type THarness = {
	state: () => TQueueState;
	events: () => readonly TQueueEvent[];
	history: () => readonly TQueueState[];
	run: (command: TQueueCommand, time: number) => TDecision;
};

export const createHarness = (
	rooms: readonly TRoomPlan[],
	policy: TQueuePolicy = DEFAULT_POLICY,
	openedAt: number = at("07:00"),
): THarness => {
	let state = emptyQueueState();
	let log: readonly TQueueEvent[] = [];
	let history: readonly TQueueState[] = [];
	const run = (command: TQueueCommand, time: number): TDecision => {
		const decision = decide(state, command, { at: time, actor: STAFF });
		if (decision.ok && !A.isEmpty(decision.events)) {
			state = A.reduce(decision.events, state, applyEvent);
			log = A.concat(log, decision.events);
			history = A.append(history, state);
		}
		return decision;
	};
	run({ type: QUEUE_COMMAND.OPEN_DAY, serviceDate: SERVICE_DATE, policy, rooms }, openedAt);
	return {
		state: (): TQueueState => state,
		events: (): readonly TQueueEvent[] => log,
		history: (): readonly TQueueState[] => history,
		run,
	};
};

export const expectOk = (decision: TDecision): readonly TQueueEvent[] => {
	if (!decision.ok) {
		throw new Error(`Expected the command to be accepted, got ${decision.code}`);
	}
	return decision.events;
};
