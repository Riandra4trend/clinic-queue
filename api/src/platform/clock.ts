export type TClock = () => number;

export const systemClock: TClock = (): number => Date.now();

export const startingAt = (isoStart: string, real: TClock = systemClock): TClock => {
	const offset = Date.parse(isoStart) - real();
	return (): number => real() + offset;
};

export type TManualClock = {
	now: TClock;
	set: (epochMs: number) => void;
	advance: (milliseconds: number) => void;
};

export const manualClock = (start: number): TManualClock => {
	let current = start;
	return {
		now: (): number => current,
		set: (epochMs: number): void => {
			current = epochMs;
		},
		advance: (milliseconds: number): void => {
			current += milliseconds;
		},
	};
};
