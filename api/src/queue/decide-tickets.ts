import {
	ERROR_CODE,
	MS_PER_MINUTE,
	QUEUE_EVENT,
	TICKET_STATUS,
	type TPriorityFlag,
	type TTicketStatus,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { makeEvent } from "./event-factory.ts";
import { flagOffsetMinutes, isTerminal } from "./ordering.ts";
import { accept, reject, type TDecision, type TDecisionContext } from "./queue-commands.ts";
import type { TQueueState, TTicket } from "./queue-types.ts";
import { requeuePlacement } from "./requeue.ts";

const MIN_REASON_LENGTH = 3;

const CALLED_ONLY: readonly TTicketStatus[] = [TICKET_STATUS.CALLED];
const ACTIVE: readonly TTicketStatus[] = [TICKET_STATUS.CALLED, TICKET_STATUS.IN_SERVICE];
const NOT_IN_ROOM: readonly TTicketStatus[] = [TICKET_STATUS.WAITING, TICKET_STATUS.CALLED];

export const withLiveTicket = (
	state: TQueueState,
	ticketId: string,
	decideFor: (ticket: TTicket) => TDecision,
): TDecision => {
	const ticket = state.tickets[ticketId];
	if (G.isNullable(ticket)) {
		return reject(ERROR_CODE.TICKET_NOT_FOUND);
	}
	return isTerminal(ticket.status) ? reject(ERROR_CODE.TICKET_FINISHED) : decideFor(ticket);
};

const requireStatus = (
	ticket: TTicket,
	allowed: readonly TTicketStatus[],
	code:
		| typeof ERROR_CODE.TICKET_NOT_CALLED
		| typeof ERROR_CODE.TICKET_NOT_ACTIVE
		| typeof ERROR_CODE.TICKET_NOT_WAITING,
	decideFor: () => TDecision,
): TDecision => (A.includes(allowed, ticket.status) ? decideFor() : reject(code));

const validReason = (reason: string): boolean => reason.trim().length >= MIN_REASON_LENGTH;

export const decideRecall = (state: TQueueState, ticket: TTicket, context: TDecisionContext): TDecision =>
	requireStatus(
		ticket,
		CALLED_ONLY,
		ERROR_CODE.TICKET_NOT_CALLED,
		(): TDecision =>
			ticket.recalls >= state.policy.maxRecalls
				? reject(ERROR_CODE.RECALL_LIMIT_REACHED)
				: accept([makeEvent(state, context, QUEUE_EVENT.TICKET_RECALLED, { ticketId: ticket.ticketId })]),
	);

export const decideSkip = (state: TQueueState, ticket: TTicket, context: TDecisionContext): TDecision =>
	requireStatus(ticket, CALLED_ONLY, ERROR_CODE.TICKET_NOT_CALLED, (): TDecision => {
		if (ticket.skips >= state.policy.maxSkips) {
			return reject(ERROR_CODE.SKIP_LIMIT_REACHED);
		}
		const placement = requeuePlacement(state, ticket, state.seq + 1);
		return accept([
			makeEvent(state, context, QUEUE_EVENT.TICKET_SKIPPED, {
				ticketId: ticket.ticketId,
				sortKey: placement.sortKey,
				orderSeq: placement.orderSeq,
			}),
		]);
	});

export const decideStart = (state: TQueueState, ticket: TTicket, context: TDecisionContext): TDecision =>
	requireStatus(
		ticket,
		CALLED_ONLY,
		ERROR_CODE.TICKET_NOT_CALLED,
		(): TDecision =>
			accept([makeEvent(state, context, QUEUE_EVENT.SERVICE_STARTED, { ticketId: ticket.ticketId })]),
	);

export const decideComplete = (state: TQueueState, ticket: TTicket, context: TDecisionContext): TDecision =>
	requireStatus(
		ticket,
		ACTIVE,
		ERROR_CODE.TICKET_NOT_ACTIVE,
		(): TDecision =>
			accept([makeEvent(state, context, QUEUE_EVENT.TICKET_COMPLETED, { ticketId: ticket.ticketId })]),
	);

export const decideNoShow = (state: TQueueState, ticket: TTicket, context: TDecisionContext): TDecision =>
	requireStatus(
		ticket,
		NOT_IN_ROOM,
		ERROR_CODE.TICKET_NOT_CALLED,
		(): TDecision =>
			accept([makeEvent(state, context, QUEUE_EVENT.TICKET_NO_SHOW, { ticketId: ticket.ticketId })]),
	);

export const decideCancel = (
	state: TQueueState,
	ticket: TTicket,
	reason: string,
	context: TDecisionContext,
): TDecision =>
	requireStatus(
		ticket,
		NOT_IN_ROOM,
		ERROR_CODE.TICKET_NOT_WAITING,
		(): TDecision =>
			validReason(reason)
				? accept([
						makeEvent(state, context, QUEUE_EVENT.TICKET_CANCELLED, {
							ticketId: ticket.ticketId,
							reason: reason.trim(),
						}),
					])
				: reject(ERROR_CODE.VALIDATION_ERROR),
	);

export const decideTransfer = (
	state: TQueueState,
	ticket: TTicket,
	toRoomId: string,
	reason: string,
	context: TDecisionContext,
): TDecision => {
	if (G.isNullable(state.rooms[toRoomId])) {
		return reject(ERROR_CODE.ROOM_NOT_FOUND);
	}
	if (toRoomId === ticket.roomId) {
		return reject(ERROR_CODE.SAME_ROOM);
	}
	return validReason(reason)
		? accept([
				makeEvent(state, context, QUEUE_EVENT.TICKET_TRANSFERRED, {
					ticketId: ticket.ticketId,
					fromRoomId: ticket.roomId,
					toRoomId,
					reason: reason.trim(),
				}),
			])
		: reject(ERROR_CODE.VALIDATION_ERROR);
};

export const decideFlag = (
	state: TQueueState,
	ticket: TTicket,
	flag: TPriorityFlag,
	reason: string,
	context: TDecisionContext,
): TDecision =>
	requireStatus(ticket, [TICKET_STATUS.WAITING], ERROR_CODE.TICKET_NOT_WAITING, (): TDecision => {
		if (A.some(ticket.flags, (record): boolean => record.flag === flag)) {
			return reject(ERROR_CODE.ALREADY_FLAGGED);
		}
		if (!validReason(reason)) {
			return reject(ERROR_CODE.VALIDATION_ERROR);
		}
		const offsetMinutes = state.policy.priorityOffsetMinutes[flag];
		const gain = Math.max(0, offsetMinutes - flagOffsetMinutes(ticket));
		return accept([
			makeEvent(state, context, QUEUE_EVENT.PRIORITY_FLAGGED, {
				ticketId: ticket.ticketId,
				flag,
				reason: reason.trim(),
				offsetMinutes,
				sortKey: ticket.sortKey - gain * MS_PER_MINUTE,
			}),
		]);
	});
