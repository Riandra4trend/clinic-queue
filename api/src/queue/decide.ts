import { ERROR_CODE, QUEUE_EVENT } from "@clinic-queue/contracts";
import { match } from "ts-pattern";
import {
	decideBookSlot,
	decideCallNext,
	decideCheckIn,
	decideCloseRoom,
	decideCompleteAndCallNext,
	decideOpenRoom,
	decideReleaseSlot,
} from "./decide-rooms.ts";
import {
	decideCancel,
	decideComplete,
	decideFlag,
	decideNoShow,
	decideRecall,
	decideSkip,
	decideStart,
	decideTransfer,
	withLiveTicket,
} from "./decide-tickets.ts";
import { makeEvent } from "./event-factory.ts";
import {
	accept,
	QUEUE_COMMAND,
	reject,
	type TDecision,
	type TDecisionContext,
	type TQueueCommand,
} from "./queue-commands.ts";
import type { TQueueState, TTicket } from "./queue-types.ts";

const decideOpenDay = (
	state: TQueueState,
	command: Extract<TQueueCommand, { type: typeof QUEUE_COMMAND.OPEN_DAY }>,
	context: TDecisionContext,
): TDecision =>
	state.serviceDate === null
		? accept([
				makeEvent(state, context, QUEUE_EVENT.DAY_OPENED, {
					serviceDate: command.serviceDate,
					policy: command.policy,
					rooms: command.rooms,
				}),
			])
		: accept([]);

const decideInOpenDay = (state: TQueueState, command: TQueueCommand, context: TDecisionContext): TDecision =>
	match(command)
		.with({ type: QUEUE_COMMAND.OPEN_DAY }, (): TDecision => accept([]))
		.with(
			{ type: QUEUE_COMMAND.BOOK_SLOT },
			(booking): TDecision => decideBookSlot(state, booking.roomId, booking.slotAt, context),
		)
		.with(
			{ type: QUEUE_COMMAND.RELEASE_SLOT },
			(release): TDecision => decideReleaseSlot(state, release.roomId, release.slotAt, context),
		)
		.with(
			{ type: QUEUE_COMMAND.OPEN_ROOM },
			(open): TDecision => decideOpenRoom(state, open.roomId, open.doctorId, context),
		)
		.with(
			{ type: QUEUE_COMMAND.CLOSE_ROOM },
			(close): TDecision => decideCloseRoom(state, close.roomId, context),
		)
		.with({ type: QUEUE_COMMAND.CHECK_IN }, (checkIn): TDecision => decideCheckIn(state, checkIn, context))
		.with({ type: QUEUE_COMMAND.CALL_NEXT }, (call): TDecision => decideCallNext(state, call.roomId, context))
		.with(
			{ type: QUEUE_COMMAND.COMPLETE_AND_CALL_NEXT },
			(call): TDecision => decideCompleteAndCallNext(state, call.roomId, context),
		)
		.with(
			{ type: QUEUE_COMMAND.RECALL },
			(recall): TDecision =>
				withLiveTicket(
					state,
					recall.ticketId,
					(ticket: TTicket): TDecision => decideRecall(state, ticket, context),
				),
		)
		.with(
			{ type: QUEUE_COMMAND.SKIP },
			(skip): TDecision =>
				withLiveTicket(
					state,
					skip.ticketId,
					(ticket: TTicket): TDecision => decideSkip(state, ticket, context),
				),
		)
		.with(
			{ type: QUEUE_COMMAND.START },
			(start): TDecision =>
				withLiveTicket(
					state,
					start.ticketId,
					(ticket: TTicket): TDecision => decideStart(state, ticket, context),
				),
		)
		.with(
			{ type: QUEUE_COMMAND.COMPLETE },
			(complete): TDecision =>
				withLiveTicket(
					state,
					complete.ticketId,
					(ticket: TTicket): TDecision => decideComplete(state, ticket, context),
				),
		)
		.with(
			{ type: QUEUE_COMMAND.NO_SHOW },
			(noShow): TDecision =>
				withLiveTicket(
					state,
					noShow.ticketId,
					(ticket: TTicket): TDecision => decideNoShow(state, ticket, context),
				),
		)
		.with(
			{ type: QUEUE_COMMAND.CANCEL },
			(cancel): TDecision =>
				withLiveTicket(
					state,
					cancel.ticketId,
					(ticket: TTicket): TDecision => decideCancel(state, ticket, cancel.reason, context),
				),
		)
		.with(
			{ type: QUEUE_COMMAND.TRANSFER },
			(transfer): TDecision =>
				withLiveTicket(
					state,
					transfer.ticketId,
					(ticket: TTicket): TDecision =>
						decideTransfer(state, ticket, transfer.toRoomId, transfer.reason, context),
				),
		)
		.with(
			{ type: QUEUE_COMMAND.FLAG },
			(flag): TDecision =>
				withLiveTicket(
					state,
					flag.ticketId,
					(ticket: TTicket): TDecision => decideFlag(state, ticket, flag.flag, flag.reason, context),
				),
		)
		.with(
			{ type: QUEUE_COMMAND.CLOSE_DAY },
			(): TDecision => accept([makeEvent(state, context, QUEUE_EVENT.DAY_CLOSED, {})]),
		)
		.exhaustive();

export const decide = (state: TQueueState, command: TQueueCommand, context: TDecisionContext): TDecision =>
	match({ command, opened: state.serviceDate !== null, closed: state.closed })
		.with(
			{ command: { type: QUEUE_COMMAND.OPEN_DAY } },
			(input): TDecision => decideOpenDay(state, input.command, context),
		)
		.with({ opened: false }, (): TDecision => reject(ERROR_CODE.DAY_NOT_OPEN))
		.with({ closed: true }, (): TDecision => reject(ERROR_CODE.DAY_CLOSED))
		.otherwise((): TDecision => decideInOpenDay(state, command, context));
