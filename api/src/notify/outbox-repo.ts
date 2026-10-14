import type { TNotificationChannel, TNotificationKind } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { TDb } from "../platform/db/database.ts";

export const OUTBOX_STATUS = {
	PENDING: "pending",
	SENT: "sent",
	FAILED: "failed",
} as const;
export type TOutboxStatus = (typeof OUTBOX_STATUS)[keyof typeof OUTBOX_STATUS];

export type TOutboxMessage = {
	id: string;
	clinicId: string;
	createdAt: number;
	kind: TNotificationKind;
	channel: TNotificationChannel;
	toPhone: string;
	body: string;
	ticketId: string | null;
	ticketNumber: string | null;
	dedupeKey: string;
	status: TOutboxStatus;
	attempts: number;
	sentAt: number | null;
};

type TOutboxRow = {
	id: string;
	clinic_id: string;
	created_at: number;
	kind: TNotificationKind;
	channel: TNotificationChannel;
	to_phone: string;
	body: string;
	ticket_id: string | null;
	ticket_number: string | null;
	dedupe_key: string;
	status: TOutboxStatus;
	attempts: number;
	sent_at: number | null;
};

export type TOutboxRepo = {
	enqueue: (message: TOutboxMessage) => boolean;
	pending: (limit: number) => readonly TOutboxMessage[];
	markSent: (messageId: string, at: number) => void;
	markFailed: (messageId: string) => void;
	list: (clinicId: string, limit: number) => readonly TOutboxMessage[];
	purgeBefore: (at: number) => number;
};

const toMessage = (row: TOutboxRow): TOutboxMessage => ({
	id: row.id,
	clinicId: row.clinic_id,
	createdAt: row.created_at,
	kind: row.kind,
	channel: row.channel,
	toPhone: row.to_phone,
	body: row.body,
	ticketId: row.ticket_id,
	ticketNumber: row.ticket_number,
	dedupeKey: row.dedupe_key,
	status: row.status,
	attempts: row.attempts,
	sentAt: row.sent_at,
});

const SELECT = `SELECT id, clinic_id, created_at, kind, channel, to_phone, body, ticket_id, ticket_number, dedupe_key,
	status, attempts, sent_at FROM outbox`;
const MAX_ATTEMPTS = 5;

export const outboxRepo = (db: TDb): TOutboxRepo => ({
	enqueue: (message: TOutboxMessage): boolean =>
		db.run(
			`INSERT OR IGNORE INTO outbox (id, clinic_id, created_at, kind, channel, to_phone, body, ticket_id, ticket_number,
				dedupe_key, status, attempts, sent_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL)`,
			message.id,
			message.clinicId,
			message.createdAt,
			message.kind,
			message.channel,
			message.toPhone,
			message.body,
			message.ticketId,
			message.ticketNumber,
			message.dedupeKey,
			OUTBOX_STATUS.PENDING,
		).changes > 0,
	pending: (limit: number): readonly TOutboxMessage[] =>
		A.map(
			db.all<TOutboxRow>(
				`${SELECT} WHERE status = ? AND attempts < ? ORDER BY created_at, id LIMIT ?`,
				OUTBOX_STATUS.PENDING,
				MAX_ATTEMPTS,
				limit,
			),
			toMessage,
		),
	markSent: (messageId: string, at: number): void => {
		db.run(
			"UPDATE outbox SET status = ?, sent_at = ?, attempts = attempts + 1 WHERE id = ?",
			OUTBOX_STATUS.SENT,
			at,
			messageId,
		);
	},
	markFailed: (messageId: string): void => {
		db.run(
			"UPDATE outbox SET attempts = attempts + 1, status = CASE WHEN attempts + 1 >= ? THEN ? ELSE status END WHERE id = ?",
			MAX_ATTEMPTS,
			OUTBOX_STATUS.FAILED,
			messageId,
		);
	},
	list: (clinicId: string, limit: number): readonly TOutboxMessage[] =>
		A.map(
			db.all<TOutboxRow>(
				`${SELECT} WHERE clinic_id = ? ORDER BY created_at DESC, id DESC LIMIT ?`,
				clinicId,
				limit,
			),
			toMessage,
		),
	purgeBefore: (at: number): number => db.run("DELETE FROM outbox WHERE created_at < ?", at).changes,
});
