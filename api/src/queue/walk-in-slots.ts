import { MS_PER_MINUTE, ORDER_BASIS, type TOrderBasis } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TRoomState, TSessionPlan } from "./queue-types.ts";

export type TSlotAssignment = {
	slotKey: number;
	takenSlot: number | null;
	orderBasis: TOrderBasis;
};

type TGridSlot = {
	startAt: number;
	endAt: number;
};

const sessionSlots = (session: TSessionPlan): readonly TGridSlot[] => {
	const length = session.slotMinutes * MS_PER_MINUTE;
	const count = Math.max(0, Math.floor((session.endAt - session.startAt) / length));
	return A.makeWithIndex(
		count,
		(index: number): TGridSlot => ({
			startAt: session.startAt + index * length,
			endAt: session.startAt + (index + 1) * length,
		}),
	);
};

export const slotGrid = (sessions: readonly TSessionPlan[]): readonly TGridSlot[] =>
	A.sort(A.flat(A.map(sessions, sessionSlots)), (left, right): number => left.startAt - right.startAt);

export const lastSessionEnd = (sessions: readonly TSessionPlan[]): number | null =>
	A.isEmpty(sessions)
		? null
		: A.reduce(sessions, Number.NEGATIVE_INFINITY, (latest: number, session): number =>
				Math.max(latest, session.endAt),
			);

export const isSlotFree = (room: TRoomState, slotAt: number): boolean =>
	!A.includes(room.bookedSlots, slotAt) && !A.includes(room.walkInSlots, slotAt);

const afterPreviousWalkIn = (room: TRoomState, slotAt: number): boolean =>
	G.isNullable(room.lastWalkInKey) || slotAt > room.lastWalkInKey;

export const assignWalkInSlot = (
	room: TRoomState,
	arrivalAt: number,
	basis: TOrderBasis,
): TSlotAssignment => {
	const free = A.find(
		slotGrid(room.sessions),
		(slot: TGridSlot): boolean =>
			slot.endAt > arrivalAt && afterPreviousWalkIn(room, slot.startAt) && isSlotFree(room, slot.startAt),
	);
	if (G.isNotNullable(free)) {
		return { slotKey: free.startAt, takenSlot: free.startAt, orderBasis: basis };
	}
	const floor = Math.max(arrivalAt, (room.lastWalkInKey ?? Number.NEGATIVE_INFINITY) + 1);
	const end = lastSessionEnd(room.sessions);
	const overflowing = G.isNotNullable(end) && basis === ORDER_BASIS.WALK_IN_SLOT;
	return {
		slotKey: G.isNullable(end) ? floor : Math.max(floor, end),
		takenSlot: null,
		orderBasis: overflowing ? ORDER_BASIS.WALK_IN_OVERFLOW : basis,
	};
};
