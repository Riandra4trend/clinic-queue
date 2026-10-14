import { AUDIT_ACTION, AUDIT_DETAIL, PRIORITY_FLAG, QUEUE_EVENT, TICKET_KIND } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { initialsOf } from "../appointments/patient-repo.ts";
import { isAppError } from "../platform/errors.ts";
import { ID_PREFIX } from "../platform/ids.ts";
import { QUEUE_COMMAND, type TQueueCommand } from "../queue/queue-commands.ts";
import type { TQueueEvent } from "../queue/queue-types.ts";
import { between, chance } from "./seed-random.ts";
import type { TAgenda, TSimEvent } from "./sim-agenda.ts";
import { SIM_EVENT } from "./sim-agenda.ts";
import { minutes, simActors, type TSimContext, type TSimOptions, type TSimRuntime } from "./sim-context.ts";

const ELDERLY_FLAG_SHARE = 0.6;
const FLAG_DELAY_MINUTES = 2;
const WALK_TO_ROOM_MINUTES = 1.5;
const STEP_OUT_NOTICE_MINUTES = 3;
const IDLE_RECHECK_MINUTES = 4;
const NEXT_CALL_GAP_MINUTES = 0.75;
const PROCEDURE_MIN_MINUTES = 6;
const PROCEDURE_MAX_MINUTES = 14;
const FALLBACK_MINUTES = 10;
const TRANSFER_REASON = "Perlu tindakan perawatan luka";
const ELDERLY_REASON = (age: number): string => `Lansia, usia ${age} tahun`;

export type TSimHandler = (event: TSimEvent) => void;

export const createSimHandler = (
	sim: TSimContext,
	agenda: TAgenda,
	runtime: TSimRuntime,
	options: TSimOptions,
): TSimHandler => {
	const actors = simActors(sim);
	const execute = (command: TQueueCommand, roomId: string | null): readonly TQueueEvent[] => {
		try {
			const result = sim.app.queue.execute({
				clinic: sim.seeded.clinic,
				command,
				actor: roomId === null ? actors.desk : actors.forRoom(roomId),
				requestId: null,
				audit: options.audited
					? {
							action: AUDIT_ACTION.QUEUE_ACTION,
							targetType: null,
							targetId: null,
							details: { [AUDIT_DETAIL.COMMAND]: command.type },
						}
					: null,
			});
			runtime.state = result.state;
			return result.events;
		} catch (error) {
			if (isAppError(error)) {
				return [];
			}
			throw error;
		}
	};
	const busyUntil = (roomId: string): number =>
		A.reduce(
			runtime.state.rooms[roomId]?.sessions ?? [],
			options.idleUntil,
			(latest: number, session): number => Math.max(latest, session.endAt),
		);
	const callNext = (at: number, roomId: string): void => {
		const room = runtime.state.rooms[roomId];
		if (G.isNullable(room) || !room.open || G.isNotNullable(room.activeTicketId)) {
			return;
		}
		const called = A.find(
			execute({ type: QUEUE_COMMAND.CALL_NEXT, roomId }, roomId),
			(event: TQueueEvent): boolean => event.type === QUEUE_EVENT.TICKET_CALLED,
		);
		if (G.isNullable(called) || called.type !== QUEUE_EVENT.TICKET_CALLED) {
			if (at < busyUntil(roomId)) {
				agenda.push({ at: at + minutes(IDLE_RECHECK_MINUTES), kind: SIM_EVENT.CALL, roomId });
			}
			return;
		}
		const ticketId = called.payload.ticketId;
		const missesCall = runtime.visits.get(ticketId)?.stepsOut === true && !runtime.skipped.has(ticketId);
		agenda.push(
			missesCall
				? { at: at + minutes(STEP_OUT_NOTICE_MINUTES), kind: SIM_EVENT.SKIP, ticketId, roomId }
				: { at: at + minutes(WALK_TO_ROOM_MINUTES), kind: SIM_EVENT.START, ticketId, roomId },
		);
	};
	const consultation = (ticketId: string, roomId: string): number =>
		roomId === sim.procedureRoomId
			? minutes(between(sim.random, PROCEDURE_MIN_MINUTES, PROCEDURE_MAX_MINUTES))
			: (runtime.visits.get(ticketId)?.durationMs ?? minutes(FALLBACK_MINUTES));
	const finish = (at: number, ticketId: string, roomId: string): void => {
		const procedureRoom = sim.procedureRoomId;
		const transfers =
			runtime.visits.get(ticketId)?.transfer === true && procedureRoom !== null && roomId !== procedureRoom;
		if (transfers && procedureRoom !== null) {
			execute(
				{ type: QUEUE_COMMAND.TRANSFER, ticketId, toRoomId: procedureRoom, reason: TRANSFER_REASON },
				roomId,
			);
			agenda.push({ at: at + minutes(1), kind: SIM_EVENT.CALL, roomId: procedureRoom });
		} else {
			execute({ type: QUEUE_COMMAND.COMPLETE, ticketId }, roomId);
		}
		agenda.push({ at: at + minutes(NEXT_CALL_GAP_MINUTES), kind: SIM_EVENT.CALL, roomId });
	};
	return (event: TSimEvent): void =>
		match(event)
			.with({ kind: SIM_EVENT.ARRIVE }, (arrive): void => {
				const visit = arrive.visit;
				const ticketId = sim.app.ids(ID_PREFIX.TICKET);
				const issued = execute(
					{
						type: QUEUE_COMMAND.CHECK_IN,
						ticketId,
						roomId: visit.roomId,
						kind: visit.kind,
						appointmentId: visit.appointment?.id ?? null,
						scheduledAt: visit.kind === TICKET_KIND.APPOINTMENT ? (visit.appointment?.slotAt ?? null) : null,
						patientRef: visit.patient.id,
						initials: initialsOf(visit.patient.fullName),
					},
					null,
				);
				runtime.visits.set(ticketId, visit);
				if (
					!A.isEmpty(issued) &&
					G.isNotNullable(visit.elderlyAge) &&
					chance(sim.random, ELDERLY_FLAG_SHARE)
				) {
					agenda.push({
						at: arrive.at + minutes(FLAG_DELAY_MINUTES),
						kind: SIM_EVENT.FLAG,
						ticketId,
						age: visit.elderlyAge,
					});
				}
			})
			.with({ kind: SIM_EVENT.FLAG }, (flag): void => {
				execute(
					{
						type: QUEUE_COMMAND.FLAG,
						ticketId: flag.ticketId,
						flag: PRIORITY_FLAG.ELDERLY,
						reason: ELDERLY_REASON(flag.age),
					},
					null,
				);
			})
			.with({ kind: SIM_EVENT.OPEN }, (open): void => {
				execute(
					{
						type: QUEUE_COMMAND.OPEN_ROOM,
						roomId: open.roomId,
						doctorId: runtime.state.rooms[open.roomId]?.doctorId ?? null,
					},
					open.roomId,
				);
				agenda.push({ at: open.at, kind: SIM_EVENT.CALL, roomId: open.roomId });
			})
			.with({ kind: SIM_EVENT.CALL }, (call): void => callNext(call.at, call.roomId))
			.with({ kind: SIM_EVENT.SKIP }, (skip): void => {
				runtime.skipped.add(skip.ticketId);
				execute({ type: QUEUE_COMMAND.SKIP, ticketId: skip.ticketId }, skip.roomId);
				agenda.push({
					at: skip.at + minutes(NEXT_CALL_GAP_MINUTES),
					kind: SIM_EVENT.CALL,
					roomId: skip.roomId,
				});
			})
			.with({ kind: SIM_EVENT.START }, (start): void => {
				execute({ type: QUEUE_COMMAND.START, ticketId: start.ticketId }, start.roomId);
				agenda.push({
					at: start.at + consultation(start.ticketId, start.roomId),
					kind: SIM_EVENT.FINISH,
					ticketId: start.ticketId,
					roomId: start.roomId,
				});
			})
			.with({ kind: SIM_EVENT.FINISH }, (done): void => finish(done.at, done.ticketId, done.roomId))
			.exhaustive();
};
