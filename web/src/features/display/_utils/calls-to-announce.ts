import type { TDisplayCall, TDisplayView } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";

export const ANNOUNCE_WINDOW_MS = 120_000;

export type THeardMark = {
	serviceDate: string;
	seq: number;
};

export const heardMarkOf = (view: TDisplayView): THeardMark => ({
	serviceDate: view.serviceDate,
	seq: view.seq,
});

const bySeq = (left: TDisplayCall, right: TDisplayCall): number => left.seq - right.seq;

export const callsToAnnounce = (view: TDisplayView, heard: THeardMark | null): readonly TDisplayCall[] => {
	if (G.isNullable(heard)) {
		return [];
	}
	const since = heard.serviceDate === view.serviceDate ? heard.seq : 0;
	const fresh = A.filter(
		view.recentCalls,
		(call: TDisplayCall): boolean => call.seq > since && view.now - call.at <= ANNOUNCE_WINDOW_MS,
	);
	return A.sort(fresh, bySeq);
};
