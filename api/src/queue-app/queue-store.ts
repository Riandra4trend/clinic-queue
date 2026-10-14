import type { TQueueEvent, TQueueState } from "../queue/queue-types.ts";
import { replay } from "../queue/reducer.ts";
import type { TQueueEventRepo } from "./queue-event-repo.ts";

const MAX_CACHED_DAYS = 64;

export type TQueueStore = {
	load: (clinicId: string, serviceDate: string) => TQueueState;
	history: (clinicId: string, serviceDate: string) => readonly TQueueEvent[];
	append: (
		clinicId: string,
		serviceDate: string,
		events: readonly TQueueEvent[],
		requestId: string | null,
	) => void;
	remember: (clinicId: string, serviceDate: string, state: TQueueState) => void;
	forget: (clinicId: string, serviceDate: string) => void;
};

const keyOf = (clinicId: string, serviceDate: string): string => `${clinicId}:${serviceDate}`;

export const createQueueStore = (events: TQueueEventRepo): TQueueStore => {
	const cache = new Map<string, TQueueState>();
	const remember = (clinicId: string, serviceDate: string, state: TQueueState): void => {
		const key = keyOf(clinicId, serviceDate);
		cache.delete(key);
		cache.set(key, state);
		if (cache.size > MAX_CACHED_DAYS) {
			const oldest = cache.keys().next().value;
			if (oldest !== undefined) {
				cache.delete(oldest);
			}
		}
	};
	return {
		load: (clinicId: string, serviceDate: string): TQueueState => {
			const cached = cache.get(keyOf(clinicId, serviceDate));
			if (cached !== undefined) {
				return cached;
			}
			const state = replay(events.listForDay(clinicId, serviceDate));
			remember(clinicId, serviceDate, state);
			return state;
		},
		history: (clinicId: string, serviceDate: string): readonly TQueueEvent[] =>
			events.listForDay(clinicId, serviceDate),
		append: (
			clinicId: string,
			serviceDate: string,
			appended: readonly TQueueEvent[],
			requestId: string | null,
		): void => events.append(clinicId, serviceDate, appended, requestId),
		remember,
		forget: (clinicId: string, serviceDate: string): void => {
			cache.delete(keyOf(clinicId, serviceDate));
		},
	};
};
