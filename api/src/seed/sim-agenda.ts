import { A, G } from "@mobily/ts-belt";
import type { TPlannedVisit } from "./seed-visits.ts";

export const SIM_EVENT = {
	ARRIVE: "arrive",
	FLAG: "flag",
	OPEN: "open",
	CALL: "call",
	START: "start",
	FINISH: "finish",
	SKIP: "skip",
} as const;

export type TSimEvent =
	| { at: number; kind: typeof SIM_EVENT.ARRIVE; visit: TPlannedVisit }
	| { at: number; kind: typeof SIM_EVENT.FLAG; ticketId: string; age: number }
	| { at: number; kind: typeof SIM_EVENT.OPEN | typeof SIM_EVENT.CALL; roomId: string }
	| {
			at: number;
			kind: typeof SIM_EVENT.START | typeof SIM_EVENT.FINISH | typeof SIM_EVENT.SKIP;
			ticketId: string;
			roomId: string;
	  };

type TQueued = {
	event: TSimEvent;
	order: number;
};

export type TAgenda = {
	push: (event: TSimEvent) => void;
	next: (horizon: number) => TSimEvent | null;
	size: () => number;
};

const comesBefore = (left: TQueued, right: TQueued): boolean =>
	left.event.at < right.event.at || (left.event.at === right.event.at && left.order < right.order);

export const createAgenda = (): TAgenda => {
	let items: readonly TQueued[] = [];
	let counter = 0;
	return {
		push: (event: TSimEvent): void => {
			counter += 1;
			const queued: TQueued = { event, order: counter };
			const index = A.getIndexBy(items, (item: TQueued): boolean => comesBefore(queued, item));
			items = G.isNullable(index)
				? A.append(items, queued)
				: A.concat(A.append(A.take(items, index), queued), A.drop(items, index));
		},
		next: (horizon: number): TSimEvent | null => {
			const head = A.head(items);
			if (G.isNullable(head) || head.event.at > horizon) {
				return null;
			}
			items = A.drop(items, 1);
			return head.event;
		},
		size: (): number => A.length(items),
	};
};
