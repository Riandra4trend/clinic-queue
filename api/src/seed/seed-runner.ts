import {
	ACTOR_TYPE,
	addDays,
	atLocalMinute,
	MS_PER_DAY,
	MS_PER_MINUTE,
	ROLE,
	startOfServiceDay,
	toServiceDate,
	weekdayOf,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TAppContext } from "../app-context.ts";
import type { TManualClock } from "../platform/clock.ts";
import { QUEUE_COMMAND } from "../queue/queue-commands.ts";
import type { TActor } from "../queue/queue-types.ts";
import { createRandom } from "../waiting/prng.ts";
import { simulateDay } from "./day-simulator.ts";
import { seedClinic, type TSeededClinic } from "./seed-catalog.ts";
import {
	BOOKED_SHARE,
	FUTURE_BOOKED_SHARE,
	FUTURE_DAYS,
	HISTORY_DAYS,
	SEED_CLINICS,
	SEED_NUMBER,
	type TSeedClinic,
} from "./seed-data.ts";
import { openingsFor, procedureRoomOf } from "./seed-openings.ts";
import { planVisits } from "./seed-visits.ts";
import type { TSimContext } from "./sim-context.ts";

export type TSeedSummary = {
	clinics: number;
	simulatedDays: number;
	futureBookings: number;
	messagesSent: number;
};

type TClinicSeedResult = {
	days: number;
	future: number;
};

const SUNDAY = 0;
const DAY_START_MINUTE = 360;
const REMINDER_MINUTE = 420;
const CLOSING_MINUTE = 1230;
const OVERTIME_MINUTES = 90;
const SETUP_LEAD_DAYS = 30;
const FUTURE_DECAY = 0.05;
const MIN_FUTURE_SHARE = 0.15;
const TODAY_BOOKED_SHARE = 0.8;
const TODAY_WALK_IN_FACTOR = 1.5;
const SYSTEM: TActor = { type: ACTOR_TYPE.SYSTEM, id: null };

const simulatePast = (sim: TSimContext, date: string): void => {
	const zone = sim.seeded.clinic.timezone;
	sim.clock.set(atLocalMinute(date, DAY_START_MINUTE, zone));
	sim.app.db.transaction((): void => {
		const visits = planVisits(sim.app, sim.seeded, sim.random, {
			date,
			bookedShare: BOOKED_SHARE,
			walkIns: true,
			walkInFactor: 1,
			bookedAt: startOfServiceDay(addDays(date, -2), zone),
		});
		const closing = atLocalMinute(date, CLOSING_MINUTE, zone);
		simulateDay(sim, visits, {
			horizon: closing,
			idleUntil: 0,
			openings: openingsFor(sim, date, null),
			audited: false,
		});
		sim.clock.set(closing);
		sim.app.queue.execute({
			clinic: sim.seeded.clinic,
			command: { type: QUEUE_COMMAND.CLOSE_DAY },
			actor: SYSTEM,
			requestId: null,
			audit: null,
		});
	});
};

const simulateToday = (sim: TSimContext, date: string, now: number, spec: TSeedClinic): void => {
	const zone = sim.seeded.clinic.timezone;
	const desk: TActor = { type: ACTOR_TYPE.STAFF, id: sim.seeded.staffIds[ROLE.DESK] ?? null };
	sim.clock.set(atLocalMinute(date, DAY_START_MINUTE, zone));
	sim.app.db.transaction((): void => {
		const visits = planVisits(sim.app, sim.seeded, sim.random, {
			date,
			bookedShare: TODAY_BOOKED_SHARE,
			walkIns: true,
			walkInFactor: TODAY_WALK_IN_FACTOR,
			bookedAt: startOfServiceDay(addDays(date, -3), zone),
		});
		sim.clock.set(Math.min(now, atLocalMinute(date, REMINDER_MINUTE, zone)));
		sim.app.reminders.send(sim.seeded.clinic, addDays(date, 1), desk, null);
		simulateDay(sim, visits, {
			horizon: now,
			idleUntil: now + OVERTIME_MINUTES * MS_PER_MINUTE,
			openings: openingsFor(sim, date, spec.lateRoomToday),
			audited: true,
		});
	});
};

const bookFuture = (sim: TSimContext, today: string): number =>
	A.reduce(
		A.makeWithIndex(FUTURE_DAYS, (index: number): number => index + 1),
		0,
		(total: number, offset: number): number =>
			total +
			A.length(
				planVisits(sim.app, sim.seeded, sim.random, {
					date: addDays(today, offset),
					bookedShare: Math.max(MIN_FUTURE_SHARE, FUTURE_BOOKED_SHARE - offset * FUTURE_DECAY),
					walkIns: false,
					walkInFactor: 0,
					bookedAt: sim.clock.now(),
				}),
			),
	);

const seedHistoryAndToday = (sim: TSimContext, now: number): TClinicSeedResult => {
	const today = toServiceDate(now, sim.seeded.clinic.timezone);
	const pastDays = A.filter(
		A.makeWithIndex(HISTORY_DAYS, (index: number): string => addDays(today, index - HISTORY_DAYS)),
		(date: string): boolean => weekdayOf(date) !== SUNDAY,
	);
	A.forEach(pastDays, (date: string): void => simulatePast(sim, date));
	sim.clock.set(atLocalMinute(today, DAY_START_MINUTE, sim.seeded.clinic.timezone));
	const future = bookFuture(sim, today);
	simulateToday(sim, today, now, sim.seeded.spec);
	sim.clock.set(now);
	return { days: A.length(pastDays) + 1, future };
};

export const runSeed = async (
	app: TAppContext,
	clock: TManualClock,
	now: number,
	pin: string,
): Promise<TSeedSummary> => {
	const random = createRandom(SEED_NUMBER);
	clock.set(now - SETUP_LEAD_DAYS * MS_PER_DAY);
	const seeded = A.map(SEED_CLINICS, (spec: TSeedClinic): TSeededClinic => seedClinic(app, spec, pin));
	const results = A.map(
		seeded,
		(clinic: TSeededClinic): TClinicSeedResult =>
			seedHistoryAndToday(
				{ app, clock, random, seeded: clinic, procedureRoomId: procedureRoomOf(clinic) },
				now,
			),
	);
	clock.set(now);
	const zone = A.head(seeded)?.clinic.timezone;
	if (G.isNotNullable(zone)) {
		app.outbox.purgeBefore(startOfServiceDay(toServiceDate(now, zone), zone));
	}
	const messagesSent = await app.dispatcher.drain();
	return {
		clinics: A.length(seeded),
		simulatedDays: A.reduce(
			results,
			0,
			(sum: number, result: TClinicSeedResult): number => sum + result.days,
		),
		futureBookings: A.reduce(
			results,
			0,
			(sum: number, result: TClinicSeedResult): number => sum + result.future,
		),
		messagesSent,
	};
};
