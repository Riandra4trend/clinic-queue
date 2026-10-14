import type { TSlotType, TSlotTypeNoShowView } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";

export const PRIOR_STRENGTH = 20;

export type TNoShowCount = {
	slotType: TSlotType;
	booked: number;
	noShows: number;
};

export const pooledRate = (counts: readonly TNoShowCount[]): number => {
	const booked = A.reduce(counts, 0, (total: number, count: TNoShowCount): number => total + count.booked);
	const noShows = A.reduce(counts, 0, (total: number, count: TNoShowCount): number => total + count.noShows);
	return booked === 0 ? 0 : noShows / booked;
};

export const shrinkRate = (noShows: number, booked: number, priorRate: number): number =>
	(noShows + priorRate * PRIOR_STRENGTH) / (booked + PRIOR_STRENGTH);

export const slotTypeRates = (counts: readonly TNoShowCount[]): readonly TSlotTypeNoShowView[] => {
	const clinicRate = pooledRate(counts);
	return A.map(
		counts,
		(count: TNoShowCount): TSlotTypeNoShowView => ({
			slotType: count.slotType,
			booked: count.booked,
			noShows: count.noShows,
			rawRate: count.booked === 0 ? 0 : count.noShows / count.booked,
			shrunkRate: shrinkRate(count.noShows, count.booked, clinicRate),
		}),
	);
};
