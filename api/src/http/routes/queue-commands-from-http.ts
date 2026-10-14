import {
	AUDIT_DETAIL,
	cancelSchema,
	ERROR_CODE,
	flagRequestSchema,
	ROOM_ACTION_PATH,
	TICKET_ACTION_PATH,
	transferSchema,
} from "@clinic-queue/contracts";
import { match } from "ts-pattern";
import type { TStaffSession } from "../../auth/auth-service.ts";
import { appError } from "../../platform/errors.ts";
import { parseWith } from "../../platform/http/validate.ts";
import { QUEUE_COMMAND, type TQueueCommand } from "../../queue/queue-commands.ts";

export const roomCommand = (action: string, roomId: string, session: TStaffSession): TQueueCommand =>
	match(action)
		.with(
			ROOM_ACTION_PATH.OPEN,
			(): TQueueCommand => ({
				type: QUEUE_COMMAND.OPEN_ROOM,
				roomId,
				doctorId: session.staff.doctorId,
			}),
		)
		.with(ROOM_ACTION_PATH.CLOSE, (): TQueueCommand => ({ type: QUEUE_COMMAND.CLOSE_ROOM, roomId }))
		.with(ROOM_ACTION_PATH.CALL_NEXT, (): TQueueCommand => ({ type: QUEUE_COMMAND.CALL_NEXT, roomId }))
		.with(
			ROOM_ACTION_PATH.COMPLETE_AND_CALL_NEXT,
			(): TQueueCommand => ({
				type: QUEUE_COMMAND.COMPLETE_AND_CALL_NEXT,
				roomId,
			}),
		)
		.otherwise((): never => {
			throw appError(ERROR_CODE.NOT_FOUND);
		});

export const ticketCommand = (action: string, ticketId: string, body: unknown): TQueueCommand =>
	match(action)
		.with(TICKET_ACTION_PATH.RECALL, (): TQueueCommand => ({ type: QUEUE_COMMAND.RECALL, ticketId }))
		.with(TICKET_ACTION_PATH.SKIP, (): TQueueCommand => ({ type: QUEUE_COMMAND.SKIP, ticketId }))
		.with(TICKET_ACTION_PATH.START, (): TQueueCommand => ({ type: QUEUE_COMMAND.START, ticketId }))
		.with(TICKET_ACTION_PATH.COMPLETE, (): TQueueCommand => ({ type: QUEUE_COMMAND.COMPLETE, ticketId }))
		.with(TICKET_ACTION_PATH.NO_SHOW, (): TQueueCommand => ({ type: QUEUE_COMMAND.NO_SHOW, ticketId }))
		.with(
			TICKET_ACTION_PATH.CANCEL,
			(): TQueueCommand => ({
				type: QUEUE_COMMAND.CANCEL,
				ticketId,
				reason: parseWith(cancelSchema, body).reason,
			}),
		)
		.with(TICKET_ACTION_PATH.TRANSFER, (): TQueueCommand => {
			const input = parseWith(transferSchema, body);
			return { type: QUEUE_COMMAND.TRANSFER, ticketId, toRoomId: input.toRoomId, reason: input.reason };
		})
		.with(TICKET_ACTION_PATH.FLAG, (): TQueueCommand => {
			const input = parseWith(flagRequestSchema, body);
			return { type: QUEUE_COMMAND.FLAG, ticketId, flag: input.flag, reason: input.reason };
		})
		.otherwise((): never => {
			throw appError(ERROR_CODE.NOT_FOUND);
		});

type TDetails = Readonly<Record<string, unknown>>;

export const commandDetails = (command: TQueueCommand): TDetails =>
	match(command)
		.with(
			{ type: QUEUE_COMMAND.FLAG },
			(flag): TDetails => ({
				[AUDIT_DETAIL.COMMAND]: flag.type,
				[AUDIT_DETAIL.FLAG]: flag.flag,
				[AUDIT_DETAIL.REASON]: flag.reason,
			}),
		)
		.with(
			{ type: QUEUE_COMMAND.TRANSFER },
			(transfer): TDetails => ({
				[AUDIT_DETAIL.COMMAND]: transfer.type,
				[AUDIT_DETAIL.REASON]: transfer.reason,
			}),
		)
		.with(
			{ type: QUEUE_COMMAND.CANCEL },
			(cancel): TDetails => ({ [AUDIT_DETAIL.COMMAND]: cancel.type, [AUDIT_DETAIL.REASON]: cancel.reason }),
		)
		.otherwise((other): TDetails => ({ [AUDIT_DETAIL.COMMAND]: other.type }));
