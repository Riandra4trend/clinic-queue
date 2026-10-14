import type { TOverbookingPolicyView } from "@clinic-queue/contracts";
import { binomialPmf, cumulativeAtMost, expectedExcess, expectedValue } from "./binomial.ts";
import { PRIOR_STRENGTH } from "./no-show-rates.ts";

const IDLE_SLOT_COST = 1;
const OVERFLOW_COST = 2;
const MAX_EXTRA = 2;
const MAX_EXTRA_SHARE = 0.15;
const ROUNDING_TOLERANCE = 1e-12;

export const OVERBOOKING_POLICY: TOverbookingPolicyView = {
	idleSlotCost: IDLE_SLOT_COST,
	overflowCost: OVERFLOW_COST,
	criticalRatio: OVERFLOW_COST / (IDLE_SLOT_COST + OVERFLOW_COST),
	maxExtra: MAX_EXTRA,
	priorStrength: PRIOR_STRENGTH,
};

export type TOverbookingAdvice = {
	recommendedExtra: number;
	expectedShows: number;
	overflowProbability: number;
	expectedOverflow: number;
};

export const extraCap = (capacity: number, policy: TOverbookingPolicyView = OVERBOOKING_POLICY): number =>
	Math.min(policy.maxExtra, Math.floor(capacity * MAX_EXTRA_SHARE));

const worthAnotherBooking = (
	capacity: number,
	bookings: number,
	showProbability: number,
	policy: TOverbookingPolicyView,
): boolean => cumulativeAtMost(binomialPmf(bookings, showProbability), capacity - 1) > policy.criticalRatio;

const chooseExtra = (
	capacity: number,
	showProbability: number,
	policy: TOverbookingPolicyView,
	extra: number,
): number =>
	extra < extraCap(capacity, policy) &&
	worthAnotherBooking(capacity, capacity + extra, showProbability, policy)
		? chooseExtra(capacity, showProbability, policy, extra + 1)
		: extra;

export const adviseOverbooking = (
	capacity: number,
	noShowRate: number,
	policy: TOverbookingPolicyView = OVERBOOKING_POLICY,
): TOverbookingAdvice => {
	const showProbability = 1 - noShowRate;
	const recommendedExtra = capacity <= 0 ? 0 : chooseExtra(capacity, showProbability, policy, 0);
	const pmf = binomialPmf(capacity + recommendedExtra, showProbability);
	return {
		recommendedExtra,
		expectedShows: expectedValue(pmf),
		overflowProbability: Math.max(0, 1 - cumulativeAtMost(pmf, capacity) - ROUNDING_TOLERANCE),
		expectedOverflow: expectedExcess(pmf, capacity),
	};
};
