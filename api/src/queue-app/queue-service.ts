import { ACTOR_TYPE, type TAuditAction, toServiceDate } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { TAuditLog } from "../audit/audit-log.ts";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TNotificationWriter } from "../notify/notification-writer.ts";
import type { TClock } from "../platform/clock.ts";
import type { TDb } from "../platform/db/database.ts";
import { appError } from "../platform/errors.ts";
import type { TLogger } from "../platform/logger.ts";
import { decide } from "../queue/decide.ts";
import { QUEUE_COMMAND, type TQueueCommand } from "../queue/queue-commands.ts";
import type { TActor, TQueueEvent, TQueueState } from "../queue/queue-types.ts";
import { applyEvent } from "../queue/reducer.ts";
import type { TQueueFanout } from "../realtime/queue-fanout.ts";
import { LOG_EVENT } from "../shared/log-events.ts";
import type { TDayPlanner } from "./day-plan.ts";
import type { TQueueStore } from "./queue-store.ts";
import type { TReadModelWriter } from "./read-models.ts";

const MAX_ATTEMPTS = 3;
const SQLITE_CONSTRAINT_PRIMARYKEY = 1555;
const SQLITE_CONSTRAINT_UNIQUE = 2067;
const SYSTEM_ACTOR: TActor = { type: ACTOR_TYPE.SYSTEM, id: null };

export type TAuditIntent = {
	action: TAuditAction;
	targetType: string | null;
	targetId: string | null;
	details: Readonly<Record<string, unknown>>;
};

export type TExecution = {
	clinic: TClinic;
	command: TQueueCommand;
	actor: TActor;
	requestId: string | null;
	audit: TAuditIntent | null;
};

export type TExecutionResult = {
	state: TQueueState;
	events: readonly TQueueEvent[];
};

export type TQueueService = {
	today: (clinic: TClinic) => string;
	current: (clinic: TClinic) => TQueueState;
	execute: (execution: TExecution) => TExecutionResult;
};

export type TQueueServiceDeps = {
	db: TDb;
	clock: TClock;
	logger: TLogger;
	store: TQueueStore;
	planner: TDayPlanner;
	readModels: TReadModelWriter;
	notifications: TNotificationWriter;
	audit: TAuditLog;
	fanout: TQueueFanout;
	afterCommit: () => void;
};

const isAppendConflict = (error: unknown): boolean => {
	const code = (error as { errcode?: number } | null)?.errcode;
	return code === SQLITE_CONSTRAINT_PRIMARYKEY || code === SQLITE_CONSTRAINT_UNIQUE;
};

export const createQueueService = (deps: TQueueServiceDeps): TQueueService => {
	const today = (clinic: TClinic): string => toServiceDate(deps.clock(), clinic.timezone);

	const commit = (
		clinic: TClinic,
		before: TQueueState,
		events: readonly TQueueEvent[],
		execution: TExecution | null,
	): TQueueState => {
		const serviceDate = before.serviceDate ?? today(clinic);
		const after = deps.db.transaction((): TQueueState => {
			deps.store.append(clinic.id, serviceDate, events, execution?.requestId ?? null);
			const next = A.reduce(events, before, applyEvent);
			deps.readModels.apply(clinic.id, next, events);
			deps.notifications.queueChanges(clinic, before, next, events, deps.clock());
			if (execution?.audit) {
				deps.audit.record({
					clinicId: clinic.id,
					actor: execution.actor,
					requestId: execution.requestId,
					...execution.audit,
				});
			}
			return next;
		});
		deps.store.remember(clinic.id, serviceDate, after);
		deps.logger.debug(LOG_EVENT.QUEUE_EVENTS_APPENDED, {
			clinic_id: clinic.id,
			seq: after.seq,
			count: A.length(events),
		});
		return after;
	};

	const openedState = (clinic: TClinic): TQueueState => {
		const serviceDate = today(clinic);
		const state = deps.store.load(clinic.id, serviceDate);
		if (state.serviceDate !== null) {
			return state;
		}
		const opening = decide(
			state,
			{
				type: QUEUE_COMMAND.OPEN_DAY,
				serviceDate,
				policy: clinic.policy,
				rooms: deps.planner.plan(clinic, serviceDate),
			},
			{ at: deps.clock(), actor: SYSTEM_ACTOR },
		);
		if (!opening.ok) {
			throw appError(opening.code);
		}
		deps.logger.info(LOG_EVENT.QUEUE_DAY_OPENED, { clinic_id: clinic.id, service_date: serviceDate });
		return commit(clinic, state, opening.events, null);
	};

	const attempt = (execution: TExecution, attemptNumber: number): TExecutionResult => {
		const before = openedState(execution.clinic);
		const decision = decide(before, execution.command, { at: deps.clock(), actor: execution.actor });
		if (!decision.ok) {
			throw appError(decision.code);
		}
		try {
			const state = commit(execution.clinic, before, decision.events, execution);
			deps.fanout.publish(execution.clinic, state);
			deps.afterCommit();
			return { state, events: decision.events };
		} catch (error) {
			if (!isAppendConflict(error) || attemptNumber >= MAX_ATTEMPTS) {
				throw error;
			}
			deps.logger.warn(LOG_EVENT.QUEUE_APPEND_CONFLICT, {
				clinic_id: execution.clinic.id,
				attempt: attemptNumber,
			});
			deps.store.forget(execution.clinic.id, today(execution.clinic));
			return attempt(execution, attemptNumber + 1);
		}
	};

	return {
		today,
		current: openedState,
		execute: (execution: TExecution): TExecutionResult => attempt(execution, 1),
	};
};
