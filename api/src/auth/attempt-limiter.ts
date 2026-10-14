import { A, G } from "@mobily/ts-belt";
import type { TClock } from "../platform/clock.ts";

export type TAttemptLimit = {
	maxFailures: number;
	windowMs: number;
};

export type TAttemptLimiter = {
	blocked: (key: string) => boolean;
	fail: (key: string) => void;
};

type TFailures = {
	count: number;
	since: number;
};

export const createAttemptLimiter = (clock: TClock, limit: TAttemptLimit): TAttemptLimiter => {
	const failures = new Map<string, TFailures>();
	const expired = (entry: TFailures): boolean => clock() - entry.since >= limit.windowMs;
	const current = (key: string): TFailures | null => {
		const entry = failures.get(key);
		return G.isNullable(entry) || expired(entry) ? null : entry;
	};
	const prune = (): void => {
		A.forEach(Array.from(failures.entries()), ([key, entry]: readonly [string, TFailures]): void => {
			if (expired(entry)) {
				failures.delete(key);
			}
		});
	};
	return {
		blocked: (key: string): boolean => (current(key)?.count ?? 0) >= limit.maxFailures,
		fail: (key: string): void => {
			prune();
			const entry = current(key);
			failures.set(
				key,
				G.isNullable(entry) ? { count: 1, since: clock() } : { ...entry, count: entry.count + 1 },
			);
		},
	};
};
